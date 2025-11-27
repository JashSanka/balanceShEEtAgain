from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import httpx
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from io import BytesIO
from fastapi.responses import StreamingResponse
import csv
from io import StringIO

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days

security = HTTPBearer()

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Pydantic Models
class UserSignUp(BaseModel):
    name: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    email: EmailStr
    created_at: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: User

class Product(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    name: str
    price: float
    units_sold: int
    revenue: float
    cost: float
    growth_rate: float
    created_at: str
    updated_at: str

class ProductCreate(BaseModel):
    name: str
    price: float = 0.0
    units_sold: int = 0
    revenue: float = 0.0
    cost: float = 0.0
    growth_rate: float = 0.0

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    price: Optional[float] = None
    units_sold: Optional[int] = None
    revenue: Optional[float] = None
    cost: Optional[float] = None
    growth_rate: Optional[float] = None

class SalesEntry(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    product_id: str
    date: str
    units: int
    revenue: float
    forecast: float
    created_at: str

class SalesCreate(BaseModel):
    product_id: str
    date: str
    units: int
    revenue: float
    forecast: float = 0.0

class Alert(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    message: str
    type: str  # info, warning, success
    is_read: bool
    created_at: str

class ChatMessage(BaseModel):
    message: str

class ChatResponse(BaseModel):
    response: str

class CSVUploadResponse(BaseModel):
    message: str
    products_created: int
    products: List[Product]

# Helper Functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
        return {"user_id": user_id}
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# Authentication Routes
@api_router.post("/auth/signup", response_model=TokenResponse)
async def signup(user_data: UserSignUp):
    # Check if user already exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create new user
    user_id = str(uuid.uuid4())
    hashed_pw = hash_password(user_data.password)
    
    user_doc = {
        "id": user_id,
        "name": user_data.name,
        "email": user_data.email,
        "password": hashed_pw,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    
    # Create access token
    access_token = create_access_token({"sub": user_id})
    
    # Create two initial products for the user
    product1_id = str(uuid.uuid4())
    product2_id = str(uuid.uuid4())
    
    now = datetime.now(timezone.utc).isoformat()
    
    product1 = {
        "id": product1_id,
        "user_id": user_id,
        "name": "Product A",
        "price": 1000.0,
        "units_sold": 100,
        "revenue": 100000.0,
        "cost": 70000.0,
        "growth_rate": 0.15,
        "created_at": now,
        "updated_at": now
    }
    
    product2 = {
        "id": product2_id,
        "user_id": user_id,
        "name": "Product B",
        "price": 1500.0,
        "units_sold": 80,
        "revenue": 120000.0,
        "cost": 90000.0,
        "growth_rate": 0.10,
        "created_at": now,
        "updated_at": now
    }
    
    await db.products.insert_many([product1, product2])
    
    # Return token and user info
    user = User(
        id=user_id,
        name=user_data.name,
        email=user_data.email,
        created_at=user_doc["created_at"]
    )
    
    return TokenResponse(access_token=access_token, user=user)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    # Find user
    user_doc = await db.users.find_one({"email": credentials.email})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Verify password
    if not verify_password(credentials.password, user_doc["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Create access token
    access_token = create_access_token({"sub": user_doc["id"]})
    
    user = User(
        id=user_doc["id"],
        name=user_doc["name"],
        email=user_doc["email"],
        created_at=user_doc["created_at"]
    )
    
    return TokenResponse(access_token=access_token, user=user)

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: dict = Depends(get_current_user)):
    user_doc = await db.users.find_one({"id": current_user["user_id"]})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    
    return User(
        id=user_doc["id"],
        name=user_doc["name"],
        email=user_doc["email"],
        created_at=user_doc["created_at"]
    )

# Product Routes
@api_router.get("/products", response_model=List[Product])
async def get_products(current_user: dict = Depends(get_current_user)):
    products = await db.products.find({"user_id": current_user["user_id"]}, {"_id": 0}).to_list(1000)
    return products

@api_router.post("/products", response_model=Product)
async def create_product(product_data: ProductCreate, current_user: dict = Depends(get_current_user)):
    product_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    product_doc = {
        "id": product_id,
        "user_id": current_user["user_id"],
        **product_data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    
    await db.products.insert_one(product_doc)
    return Product(**product_doc)

@api_router.post("/products/upload-csv", response_model=CSVUploadResponse)
async def upload_products_csv(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    """
    Upload products via CSV file.
    Expected CSV format (with header):
    name,price,units_sold,revenue,cost,growth_rate
    
    Example:
    Product X,1200,50,60000,40000,0.12
    Product Y,800,120,96000,65000,0.08
    """
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="File must be a CSV")
    
    try:
        # Read CSV file
        contents = await file.read()
        decoded = contents.decode('utf-8')
        csv_reader = csv.DictReader(StringIO(decoded))
        
        products_created = []
        now = datetime.now(timezone.utc).isoformat()
        
        for row in csv_reader:
            # Validate and parse row data
            try:
                product_id = str(uuid.uuid4())
                
                # Parse numeric fields with defaults
                price = float(row.get('price', 0))
                units_sold = int(row.get('units_sold', 0))
                revenue = float(row.get('revenue', 0))
                cost = float(row.get('cost', 0))
                growth_rate = float(row.get('growth_rate', 0))
                
                product_doc = {
                    "id": product_id,
                    "user_id": current_user["user_id"],
                    "name": row.get('name', 'Unnamed Product'),
                    "price": price,
                    "units_sold": units_sold,
                    "revenue": revenue,
                    "cost": cost,
                    "growth_rate": growth_rate,
                    "created_at": now,
                    "updated_at": now
                }
                
                await db.products.insert_one(product_doc)
                products_created.append(Product(**product_doc))
                
            except (ValueError, KeyError) as e:
                logger.warning(f"Skipping invalid row: {row}. Error: {str(e)}")
                continue
        
        if not products_created:
            raise HTTPException(
                status_code=400,
                detail="No valid products found in CSV. Please check the format."
            )
        
        return CSVUploadResponse(
            message=f"Successfully uploaded {len(products_created)} products",
            products_created=len(products_created),
            products=products_created
        )
        
    except Exception as e:
        logger.error(f"CSV Upload Error: {str(e)}")
        raise HTTPException(status_code=400, detail=f"Failed to process CSV: {str(e)}")

@api_router.put("/products/{product_id}", response_model=Product)
async def update_product(
    product_id: str,
    product_data: ProductUpdate,
    current_user: dict = Depends(get_current_user)
):
    # Check if product exists and belongs to user
    existing = await db.products.find_one({"id": product_id, "user_id": current_user["user_id"]})
    if not existing:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Update fields
    update_data = {k: v for k, v in product_data.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.products.update_one(
        {"id": product_id},
        {"$set": update_data}
    )
    
    updated = await db.products.find_one({"id": product_id}, {"_id": 0})
    return Product(**updated)

@api_router.delete("/products/{product_id}")
async def delete_product(product_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.products.delete_one({"id": product_id, "user_id": current_user["user_id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"message": "Product deleted successfully"}

# Sales Routes
@api_router.get("/sales", response_model=List[SalesEntry])
async def get_sales(current_user: dict = Depends(get_current_user)):
    sales = await db.sales.find({"user_id": current_user["user_id"]}, {"_id": 0}).to_list(1000)
    return sales

@api_router.post("/sales", response_model=SalesEntry)
async def create_sales(sales_data: SalesCreate, current_user: dict = Depends(get_current_user)):
    sales_id = str(uuid.uuid4())
    
    sales_doc = {
        "id": sales_id,
        "user_id": current_user["user_id"],
        **sales_data.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.sales.insert_one(sales_doc)
    return SalesEntry(**sales_doc)

# Helper function to generate smart alerts
async def generate_smart_alerts(user_id: str):
    """Generate alerts based on business metrics"""
    products = await db.products.find({"user_id": user_id}, {"_id": 0}).to_list(1000)
    
    if not products:
        return
    
    alerts_to_create = []
    now = datetime.now(timezone.utc).isoformat()
    
    for product in products:
        units_sold = product.get("units_sold", 0)
        revenue = product.get("revenue", 0)
        cost = product.get("cost", 0)
        growth_rate = product.get("growth_rate", 0)
        
        # 1. Critical Low Units Alert (if units sold < 20) - RED/CRITICAL
        if units_sold < 20:
            alert_msg = f"🚨 CRITICAL: {product['name']} has critically low units ({units_sold}). Immediate restocking required!"
            alerts_to_create.append({
                "id": str(uuid.uuid4()),
                "user_id": user_id,
                "message": alert_msg,
                "type": "critical",
                "is_read": False,
                "created_at": now
            })
        # 2. Low Inventory Alert (if units sold < 50) - YELLOW/WARNING
        elif units_sold < 50:
            alert_msg = f"⚠️ Low inventory: {product['name']} has only {units_sold} units. Consider restocking or promotional campaigns."
            alerts_to_create.append({
                "id": str(uuid.uuid4()),
                "user_id": user_id,
                "message": alert_msg,
                "type": "warning",
                "is_read": False,
                "created_at": now
            })
        
        # 3. Critically Low Sales Alert (if revenue < $10,000) - RED/CRITICAL
        if revenue < 10000:
            alert_msg = f"🚨 CRITICAL: {product['name']} has critically low sales (${revenue:,.2f}). Urgent action needed!"
            alerts_to_create.append({
                "id": str(uuid.uuid4()),
                "user_id": user_id,
                "message": alert_msg,
                "type": "critical",
                "is_read": False,
                "created_at": now
            })
        # 4. Low Sales Alert (if revenue < $50,000) - YELLOW/WARNING
        elif revenue < 50000:
            alert_msg = f"📉 Low sales: {product['name']} revenue is ${revenue:,.2f}, below expected threshold. Review pricing strategy."
            alerts_to_create.append({
                "id": str(uuid.uuid4()),
                "user_id": user_id,
                "message": alert_msg,
                "type": "warning",
                "is_read": False,
                "created_at": now
            })
        
        # 5. Negative Growth Alert (if growth rate < 0) - YELLOW/WARNING
        if growth_rate < 0:
            alert_msg = f"⚡ Market turbulence: {product['name']} showing negative growth rate of {growth_rate*100:.1f}%. Immediate action needed."
            alerts_to_create.append({
                "id": str(uuid.uuid4()),
                "user_id": user_id,
                "message": alert_msg,
                "type": "warning",
                "is_read": False,
                "created_at": now
            })
        
        # 6. Low Profit Margin Alert (if margin < 20%) - YELLOW/WARNING
        if revenue > 0:
            profit_margin = ((revenue - cost) / revenue) * 100
            if profit_margin < 20:
                alert_msg = f"💰 Low profit margin: {product['name']} has {profit_margin:.1f}% margin. Consider cost optimization."
                alerts_to_create.append({
                    "id": str(uuid.uuid4()),
                    "user_id": user_id,
                    "message": alert_msg,
                    "type": "warning",
                    "is_read": False,
                    "created_at": now
                })
        
        # 7. High Performer Alert (if profit > $40,000) - GREEN/SUCCESS
        profit = revenue - cost
        if profit > 40000:
            alert_msg = f"🎉 High performer: {product['name']} generated ${profit:,.2f} profit! Consider scaling this product."
            alerts_to_create.append({
                "id": str(uuid.uuid4()),
                "user_id": user_id,
                "message": alert_msg,
                "type": "success",
                "is_read": False,
                "created_at": now
            })
    
    # Check if similar alerts already exist (avoid duplicates)
    if alerts_to_create:
        # Delete old unread alerts to avoid spam (keep read alerts for history)
        await db.alerts.delete_many({
            "user_id": user_id,
            "is_read": False
        })
        
        # Insert new alerts
        await db.alerts.insert_many(alerts_to_create)

# Alerts Routes
@api_router.get("/alerts", response_model=List[Alert])
async def get_alerts(current_user: dict = Depends(get_current_user)):
    # Just fetch alerts without regenerating
    alerts = await db.alerts.find({"user_id": current_user["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return alerts

@api_router.post("/alerts/generate")
async def generate_alerts_endpoint(current_user: dict = Depends(get_current_user)):
    """Manually trigger alert generation"""
    await generate_smart_alerts(current_user["user_id"])
    alerts = await db.alerts.find({"user_id": current_user["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return {"message": "Alerts generated", "count": len(alerts)}

@api_router.post("/alerts/mark-read/{alert_id}")
async def mark_alert_read(alert_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.alerts.update_one(
        {"id": alert_id, "user_id": current_user["user_id"]},
        {"$set": {"is_read": True}}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Alert not found")
    return {"message": "Alert marked as read"}

@api_router.post("/alerts/create")
async def create_alert_internal(message: str, alert_type: str, current_user: dict = Depends(get_current_user)):
    alert_id = str(uuid.uuid4())
    
    alert_doc = {
        "id": alert_id,
        "user_id": current_user["user_id"],
        "message": message,
        "type": alert_type,
        "is_read": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.alerts.insert_one(alert_doc)
    return Alert(**alert_doc)

# Forecast calculation
@api_router.post("/forecast")
async def calculate_forecast(product_id: str, current_user: dict = Depends(get_current_user)):
    product = await db.products.find_one({"id": product_id, "user_id": current_user["user_id"]}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Sales Forecast = Previous Period's Sales × (1 + Expected Growth Rate)
    current_units = product.get("units_sold", 0)
    growth_rate = product.get("growth_rate", 0)
    
    forecast_units = current_units * (1 + growth_rate)
    forecast_revenue = forecast_units * product.get("price", 0)
    
    return {
        "product_id": product_id,
        "current_units": current_units,
        "forecast_units": round(forecast_units, 2),
        "current_revenue": product.get("revenue", 0),
        "forecast_revenue": round(forecast_revenue, 2),
        "growth_rate": growth_rate
    }

# AI Chat (ShubhLabh)
@api_router.post("/chat", response_model=ChatResponse)
async def chat_with_ai(chat_data: ChatMessage, current_user: dict = Depends(get_current_user)):
    try:
        # Keywords that indicate business-related queries
        business_keywords = [
            'product', 'revenue', 'cost', 'profit', 'sales', 'growth', 
            'forecast', 'price', 'units', 'sold', 'margin', 'balancesheet',
            'business', 'analytics', 'performance', 'top', 'best', 'worst',
            'compare', 'total', 'earning', 'expenditure', 'rate'
        ]
        
        # Check if the message is business-related
        message_lower = chat_data.message.lower()
        is_business_query = any(keyword in message_lower for keyword in business_keywords)
        
        # Prepare the message to send to AI
        if is_business_query:
            # Fetch user's business data to provide context to AI
            products = await db.products.find({"user_id": current_user["user_id"]}, {"_id": 0}).to_list(1000)
            user = await db.users.find_one({"id": current_user["user_id"]}, {"_id": 0})
            
            # Calculate business metrics
            total_revenue = sum(p.get("revenue", 0) for p in products)
            total_cost = sum(p.get("cost", 0) for p in products)
            total_profit = total_revenue - total_cost
            total_units = sum(p.get("units_sold", 0) for p in products)
            
            # Format business context for AI
            business_context = f"""
You are ShubhLabh, a business analytics assistant for BalanceSHEEt platform.

USER'S BUSINESS DATA:
Owner: {user.get('name', 'User')}

SUMMARY METRICS:
- Total Revenue: ${total_revenue:,.2f}
- Total Cost: ${total_cost:,.2f}
- Total Profit: ${total_profit:,.2f}
- Total Units Sold: {total_units}
- Number of Products: {len(products)}

PRODUCTS DETAILS:
"""
            
            for i, product in enumerate(products, 1):
                profit = product.get("revenue", 0) - product.get("cost", 0)
                profit_margin = (profit / product.get("revenue", 1)) * 100 if product.get("revenue", 0) > 0 else 0
                forecast_units = int(product.get("units_sold", 0) * (1 + product.get("growth_rate", 0)))
                forecast_revenue = forecast_units * product.get("price", 0)
                
                business_context += f"""
{i}. {product.get('name', 'Unknown')}:
   - Price: ${product.get('price', 0):,.2f}
   - Units Sold: {product.get('units_sold', 0)}
   - Revenue: ${product.get('revenue', 0):,.2f}
   - Cost: ${product.get('cost', 0):,.2f}
   - Profit: ${profit:,.2f} ({profit_margin:.1f}% margin)
   - Growth Rate: {product.get('growth_rate', 0) * 100:.1f}%
   - Forecast (Next Period): {forecast_units} units / ${forecast_revenue:,.2f}
"""
            
            # Combine user question with business context
            ai_message = f"""{business_context}

USER QUESTION: {chat_data.message}

Answer the user's question using the business data above. Be specific with numbers and provide actionable insights."""
        else:
            # For general queries, send the message as-is
            ai_message = chat_data.message
        
        async with httpx.AsyncClient() as client:
            response = await client.post(
                'https://agent-prod.studio.lyzr.ai/v3/inference/chat/',
                headers={
                    'Content-Type': 'application/json',
                    'x-api-key': 'sk-default-m9cMRZXPRyCcPZKTVcvB0CddiDX98ltf'
                },
                json={
                    "user_id": current_user["user_id"],
                    "agent_id": "6914c2b3805206bbcf61c802",
                    "session_id": f"{current_user['user_id']}-session",
                    "message": ai_message
                },
                timeout=30.0
            )
            response.raise_for_status()
            data = response.json()
            
            # Extract response from API
            ai_response = data.get('response', 'Sorry, I could not process your request.')
            
            return ChatResponse(response=ai_response)
    except Exception as e:
        logger.error(f"AI Chat Error: {str(e)}")
        return ChatResponse(response="I'm experiencing technical difficulties. Please try again later.")

# Export Routes
@api_router.get("/export/csv")
async def export_csv(current_user: dict = Depends(get_current_user)):
    # Get user's products
    products = await db.products.find({"user_id": current_user["user_id"]}, {"_id": 0}).to_list(1000)
    
    # Create CSV
    output = StringIO()
    writer = csv.writer(output)
    
    # Write headers
    writer.writerow(["Product Name", "Price", "Units Sold", "Revenue", "Cost", "Profit", "Growth Rate"])
    
    # Write data
    for product in products:
        profit = product.get("revenue", 0) - product.get("cost", 0)
        writer.writerow([
            product.get("name", ""),
            product.get("price", 0),
            product.get("units_sold", 0),
            product.get("revenue", 0),
            product.get("cost", 0),
            profit,
            f"{product.get('growth_rate', 0) * 100}%"
        ])
    
    output.seek(0)
    
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=balancesheet_export.csv"}
    )

@api_router.get("/export/pdf")
async def export_pdf(current_user: dict = Depends(get_current_user)):
    # Get user's products
    products = await db.products.find({"user_id": current_user["user_id"]}, {"_id": 0}).to_list(1000)
    user = await db.users.find_one({"id": current_user["user_id"]}, {"_id": 0})
    
    # Create PDF
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter)
    elements = []
    
    styles = getSampleStyleSheet()
    
    # Title
    title = Paragraph("<b>BalanceSHEEt - Business Analytics Report</b>", styles['Title'])
    elements.append(title)
    elements.append(Spacer(1, 12))
    
    # User info
    user_info = Paragraph(f"<b>User:</b> {user.get('name', 'N/A')}<br/><b>Email:</b> {user.get('email', 'N/A')}<br/><b>Generated:</b> {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')}", styles['Normal'])
    elements.append(user_info)
    elements.append(Spacer(1, 20))
    
    # Products table
    data = [["Product", "Price", "Units", "Revenue", "Cost", "Profit", "Growth"]]
    
    for product in products:
        profit = product.get("revenue", 0) - product.get("cost", 0)
        data.append([
            product.get("name", ""),
            f"${product.get('price', 0):,.2f}",
            str(product.get("units_sold", 0)),
            f"${product.get('revenue', 0):,.2f}",
            f"${product.get('cost', 0):,.2f}",
            f"${profit:,.2f}",
            f"{product.get('growth_rate', 0) * 100:.1f}%"
        ])
    
    table = Table(data)
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 12),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
        ('GRID', (0, 0), (-1, -1), 1, colors.black)
    ]))
    
    elements.append(table)
    
    doc.build(elements)
    buffer.seek(0)
    
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=balancesheet_report.pdf"}
    )

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()