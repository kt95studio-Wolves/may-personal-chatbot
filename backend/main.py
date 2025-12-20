import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict
import torch
from transformers import GPT2Tokenizer, GPT2LMHeadModel

# --- Configuration & Model Loading ---
# Load model globally so it only loads once on startup
print("Loading model... this may take a moment.")
tokenizer = GPT2Tokenizer.from_pretrained("af1tang/personaGPT")
model = GPT2LMHeadModel.from_pretrained("af1tang/personaGPT")

if torch.cuda.is_available():
    model = model.cuda()
print("Model loaded.")


# --- Utility Functions (Adapted from your snippet) ---
def to_data(x):
    if torch.cuda.is_available():
        x = x.cpu()
    return x.data.numpy()


def to_var(x):
    if not torch.is_tensor(x):
        x = torch.Tensor(x)
    if torch.cuda.is_available():
        x = x.cuda()
    return x


def generate_next(bot_input_ids, top_k=10, top_p=0.92, max_length=1000):
    # Generates the next response based on the history (bot_input_ids)
    full_msg = model.generate(
        bot_input_ids,
        do_sample=True,
        top_k=top_k,
        top_p=top_p,
        max_length=max_length,
        pad_token_id=tokenizer.eos_token_id,
    )
    # Slice to get only the new tokens generated
    msg = to_data(full_msg.detach()[0])[bot_input_ids.shape[-1] :]
    return msg, full_msg


# --- Pydantic Models ---
class ChatInput(BaseModel):
    text: str
    session_id: str = "default"  # Allows multiple users to have separate chats


class ChatResponse(BaseModel):
    response: str
    session_id: str


class ResetRequest(BaseModel):
    session_id: str


# --- FastAPI App Setup ---
app = FastAPI(debug=True)

origins = [
    "http://localhost:5173",
    "http://localhost:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- In-Memory Database ---
# Stores the raw tensor history for each session
# Format: { "session_id": torch.Tensor(history) }
memory_db: Dict[str, torch.Tensor] = {}


@app.get("/")
def health_check():
    return {"status": "ok", "model": "af1tang/personaGPT"}


@app.post("/chat", response_model=ChatResponse)
def chat_endpoint(chat_input: ChatInput):
    user_input = chat_input.text
    session_id = chat_input.session_id

    # 1. Prepare User Input
    # Encode the new user input, add the end-of-sentence token
    new_user_input_ids = tokenizer.encode(
        user_input + tokenizer.eos_token, return_tensors="pt"
    )
    new_user_input_ids = to_var(new_user_input_ids)

    # 2. Retrieve History
    if session_id in memory_db:
        # Concatenate old history with new user input
        bot_input_ids = torch.cat([memory_db[session_id], new_user_input_ids], dim=-1)
    else:
        # Start fresh
        bot_input_ids = new_user_input_ids

    # 3. Generate Response
    # We catch errors to prevent server crashes on model hiccups
    try:
        response_ids, new_history_tensor = generate_next(bot_input_ids)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    # 4. Decode Response
    bot_response = tokenizer.decode(response_ids, skip_special_tokens=True)

    # 5. Update Memory
    memory_db[session_id] = new_history_tensor

    return ChatResponse(response=bot_response, session_id=session_id)


@app.post("/reset")
def reset_chat(req: ResetRequest):
    """Clears the history for a specific session."""
    if req.session_id in memory_db:
        del memory_db[req.session_id]
        return {"message": f"History cleared for {req.session_id}"}
    return {"message": "Session not found or already empty"}


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
