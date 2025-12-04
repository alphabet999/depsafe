from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from pydantic import BaseModel
from typing import Optional
from jose import JWTError, jwt
from app.core import security, database
from datetime import timedelta

router = APIRouter(tags=["auth"])

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

class Token(BaseModel):
    access_token: str
    token_type: str

class User(BaseModel):
    username: str
    email: Optional[str] = None
    full_name: Optional[str] = None
    disabled: Optional[bool] = None
    is_admin: Optional[bool] = None
    must_change_password: Optional[bool] = None

class UserInDB(User):
    hashed_password: str

class UserCreate(User):
    password: str

class PasswordChange(BaseModel):
    old_password: str
    new_password: str

async def get_current_user(token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, security.SECRET_KEY, algorithms=[security.ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    
    user_dict = await database.get_user_by_username(username)
    if user_dict is None:
        raise credentials_exception
    return user_dict

async def get_current_active_user(current_user: dict = Depends(get_current_user)):
    if current_user.get("disabled"):
        raise HTTPException(status_code=400, detail="Inactive user")
    return current_user

@router.post("/token", response_model=Token)
async def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends()):
    user = await database.get_user_by_username(form_data.username)
    if not user or not security.verify_password(form_data.password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=security.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = security.create_access_token(
        data={"sub": user["username"]}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@router.post("/register", response_model=Token)
async def register_user(user: UserCreate):
    existing_user = await database.get_user_by_username(user.username)
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already registered")
    
    hashed_password = security.get_password_hash(user.password)
    user_id = await database.create_user(user.username, hashed_password, user.full_name, user.email)
    
    if not user_id:
        raise HTTPException(status_code=500, detail="Failed to create user")
        
    access_token_expires = timedelta(minutes=security.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = security.create_access_token(
        data={"sub": user.username}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/users/me", response_model=User)
async def read_users_me(current_user: dict = Depends(get_current_active_user)):
    return current_user

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[str] = None

@router.put("/users/me", response_model=User)
async def update_user_profile(user_update: UserUpdate, current_user: dict = Depends(get_current_active_user)):
    success = await database.update_user_profile(
        current_user["username"],
        user_update.full_name,
        user_update.email
    )
    
    if not success:
        raise HTTPException(status_code=500, detail="Failed to update profile")
    
    # Return updated user
    updated_user = await database.get_user_by_username(current_user["username"])
    return updated_user


@router.post("/users/me/password")
async def change_password(password_data: PasswordChange, current_user: dict = Depends(get_current_active_user)):
    if not security.verify_password(password_data.old_password, current_user["hashed_password"]):
        raise HTTPException(status_code=400, detail="Incorrect old password")
    
    new_hashed_password = security.get_password_hash(password_data.new_password)
    success = await database.update_user_password(current_user["username"], new_hashed_password)
    
    if not success:
        raise HTTPException(status_code=500, detail="Failed to update password")
    
    # Clear must_change_password flag
    await database.clear_must_change_password(current_user["username"])
        
    return {"message": "Password updated successfully"}
