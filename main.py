import os
import json
from typing import Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse
from pydantic import BaseModel
from dotenv import load_dotenv
import boto3

# Load environment variables
load_dotenv()

app = FastAPI(title="نظام تطوير الأداء الشخصي")

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# AWS Bedrock Client
bedrock_agent = boto3.client(
    'bedrock-agent-runtime',
    region_name=os.getenv('AWS_REGION', 'us-east-1'),
    aws_access_key_id=os.getenv('AWS_ACCESS_KEY_ID'),
    aws_secret_access_key=os.getenv('AWS_SECRET_ACCESS_KEY')
)

# Load employee data
def load_employees():
    try:
        with open('employees.json', 'r', encoding='utf-8') as f:
            return json.load(f)
    except FileNotFoundError:
        return {"employees": []}

# Request/Response Models
class ChatRequest(BaseModel):
    query: str
    employee_id: str

class ChatResponse(BaseModel):
    answer: str
    insights: list

# HTML Routes
@app.get("/", response_class=HTMLResponse)
async def serve_login():
    """Serve login page"""
    return FileResponse('frontend/login.html')

@app.get("/dashboard", response_class=HTMLResponse)
async def serve_dashboard():
    """Serve employee dashboard"""
    return FileResponse('frontend/dashboard.html')

@app.get("/chat", response_class=HTMLResponse)
async def serve_chat():
    """Serve chat page"""
    return FileResponse('frontend/chat.html')

# Static files
@app.get("/styles.css")
async def serve_css():
    return FileResponse('frontend/styles.css')

@app.get("/app.js")
async def serve_js():
    return FileResponse('frontend/app.js')

# API Routes
@app.get("/api/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "message": "النظام جاهز"}

@app.get("/api/employees")
async def get_all_employees():
    """Get employee list for dropdown (only ID and name)"""
    data = load_employees()
    employees_list = [
        {
            "employeeId": emp['employeeId'],
            "name": emp['profile']['firstName'],
            "position": emp['profile']['position']
        }
        for emp in data.get('employees', [])
    ]
    return {"employees": employees_list}

@app.get("/api/employees/{employee_id}")
async def get_employee(employee_id: str):
    """Get complete employee data for personal dashboard"""
    employees_data = load_employees()
    employee = next(
        (e for e in employees_data.get('employees', []) if e['employeeId'] == employee_id),
        None
    )
    
    if not employee:
        raise HTTPException(status_code=404, detail="الموظف غير موجود")
    
    return employee

@app.post("/api/chat")
async def chat_with_ai(request: ChatRequest):
    """
    AI Chatbot with RAG on Saudi Labor Law + Employee Context
    Returns personalized advice in Arabic
    """
    try:
        employees_data = load_employees()
        employee = next(
            (e for e in employees_data.get('employees', []) 
             if e['employeeId'] == request.employee_id),
            None
        )
        
        if not employee:
            raise HTTPException(status_code=404, detail="الموظف غير موجود")
        
        # Build employee context for LLM
        context = f"""
معلومات الموظف الحالية:

الوظيفة: {employee['profile']['position']}
القسم: {employee['profile']['department']}

الأهداف:
- إجمالي التقدم: {employee['performanceGoals']['overallProgress']}%
- عدد الأهداف: {len(employee['performanceGoals']['goals'])}

المهام:
- معدل الإنجاز: {employee['tasks']['completionRate']}%
- مهام متأخرة: {employee['tasks']['overdue']}

التدريب:
- الامتثال: {employee['training']['mandatory']['complianceRate']}%
- دورات معلقة: {employee['training']['mandatory']['pending']}

الحضور:
- نقاط الالتزام: {employee['attendance']['thisMonth']['punctualityScore']}%
- أيام التأخير هذا الشهر: {employee['attendance']['thisMonth']['lateDays']}

الرصيد الإجازات:
- إجازات سنوية متبقية: {employee['leaveBalance']['annualLeave']['available']} يوم
"""
        
        # Build prompt
        full_prompt = f"""أنت مساعد ذكي للتطوير الوظيفي في شركة سعودية. مهمتك مساعدة الموظف على:
1. فهم حقوقه وفقاً لنظام العمل السعودي
2. تحسين أدائه الوظيفي
3. التخطيط للتطوير المهني
4. إدارة المهام والأولويات

{context}

سؤال الموظف: {request.query}

قدم إجابة واضحة ومفيدة باللغة العربية، مع التركيز على النصائح العملية والخطوات القابلة للتنفيذ."""

        # Call AWS Bedrock Knowledge Base
        kb_id = os.getenv('BEDROCK_KB_ID')
        model_arn = os.getenv(
            'BEDROCK_MODEL_ARN',
            'arn:aws:bedrock:us-east-1::foundation-model/anthropic.claude-3-haiku-20240307-v1:0'
        )
        
        if not kb_id:
            # Fallback without Bedrock
            return ChatResponse(
                answer="عذراً، نظام الذكاء الاصطناعي غير متاح حالياً. يرجى التأكد من إعداد AWS Bedrock في ملف .env",
                insights=employee.get('actionableInsights', [])
            )
        
        # Call Bedrock RAG API
        result = bedrock_agent.retrieve_and_generate(
            input={'text': full_prompt},
            retrieveAndGenerateConfiguration={
                'type': 'KNOWLEDGE_BASE',
                'knowledgeBaseConfiguration': {
                    'knowledgeBaseId': kb_id,
                    'modelArn': model_arn,
                    'retrievalConfiguration': {
                        'vectorSearchConfiguration': {
                            'numberOfResults': 5
                        }
                    }
                }
            }
        )
        
        answer = result['output']['text']
        
        return ChatResponse(
            answer=answer,
            insights=employee.get('actionableInsights', [])
        )
        
    except Exception as e:
        print(f"Error in chat endpoint: {str(e)}")
        return ChatResponse(
            answer=f"عذراً، حدث خطأ في معالجة سؤالك. الرجاء المحاولة مرة أخرى.",
            insights=[]
        )

def response(status_code, body):
    return {
        'statusCode': status_code,
        'headers': {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Headers': 'Content-Type',
            'Access-Control-Allow-Methods': 'OPTIONS,POST,GET'
        },
        'body': json.dumps(body, default=str, ensure_ascii=False)
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)