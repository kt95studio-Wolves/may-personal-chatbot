import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict
import torch
from transformers import GPT2Tokenizer, GPT2LMHeadModel

# --- Configuration & Model Loading ---
print("Loading model... this may take a moment.")
tokenizer = GPT2Tokenizer.from_pretrained("af1tang/personaGPT")
model = GPT2LMHeadModel.from_pretrained("af1tang/personaGPT")

if torch.cuda.is_available():
    model = model.cuda()
print("Model loaded.")

# --- MAY's Persona Definition ---
# These sentences are injected into the history at the start of every session.
MAY_PERSONA = [
    "My name is 'May'.",
    "I am an AI companion designed to assist and engage in meaningful conversations.",
    "I was created by Kaushik Tambe, as a part of GENESIS project.",
    "Gensis is an open-source project focused on AI Integration.",
]


# --- Utility Functions ---
def to_data(x):
    if torch.cuda.is_available():
        x = x.cpu()
    return x.data.numpy()


def to_var(x):
    if not torch.is_tensor(x):
        x = torch.tensor(x)  # Changed from Tensor to tensor to avoid warning
    if torch.cuda.is_available():
        x = x.cuda()
    return x


def get_persona_ids():
    """Encodes the persona list into a tensor for the model initialization."""
    # Join sentences with EOS token so the model sees them as distinct attributes
    persona_text = tokenizer.eos_token.join(MAY_PERSONA) + tokenizer.eos_token
    return to_var(tokenizer.encode(persona_text, return_tensors="pt"))


def generate_next(bot_input_ids, top_k=10, top_p=0.92, max_length=1000):
    # Generates the next response based on the history (bot_input_ids)
    full_msg = model.generate(
        bot_input_ids,
        do_sample=True,
        top_k=top_k,
        top_p=top_p,
        max_length=max_length,
        pad_token_id=tokenizer.eos_token_id,
        temperature=0.7,  # Added temperature to keep her calm
        # --- NEW PARAMETERS FOR GRAMMAR ---
        repetition_penalty=1.2,  # Crucial: Penalizes repeating words/phrases
        no_repeat_ngram_size=3,  # Prevents repeating 3-word patterns
        early_stopping=True,  # Helps finish sentences cleanly
        min_length=5,
    )
    # Slice to get only the new tokens generated
    msg = to_data(full_msg.detach()[0])[bot_input_ids.shape[-1] :]
    return msg, full_msg


# --- Pydantic Models ---
class ChatInput(BaseModel):
    text: str
    session_id: str = "default"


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
# Format: { "session_id": torch.Tensor(history) }
memory_db: Dict[str, torch.Tensor] = {}


@app.get("/")
def health_check():
    return {"status": "ok", "identity": "MAY"}


@app.post("/chat", response_model=ChatResponse)
def chat_endpoint(chat_input: ChatInput):
    user_input = chat_input.text
    session_id = chat_input.session_id

    # 1. Initialize Session with Persona if New
    if session_id not in memory_db:
        # Instead of empty, we start with the Persona
        memory_db[session_id] = get_persona_ids()

    # 2. Prepare User Input
    new_user_input_ids = tokenizer.encode(
        user_input + tokenizer.eos_token, return_tensors="pt"
    )
    new_user_input_ids = to_var(new_user_input_ids)

    # 3. Concatenate History
    bot_input_ids = torch.cat([memory_db[session_id], new_user_input_ids], dim=-1)

    # 4. Context Management (Safety Trimming)
    # GPT-2 limit is 1024 tokens. If we are getting close, we trim the middle.
    # We MUST keep the beginning (Persona) and the end (Recent context).
    if bot_input_ids.shape[-1] > 900:
        # Keep approx first 200 tokens (The Persona Definition)
        persona_part = bot_input_ids[:, :200]
        # Keep the last 600 tokens (Recent Conversation)
        recent_part = bot_input_ids[:, -600:]
        bot_input_ids = torch.cat([persona_part, recent_part], dim=-1)

    # 5. Generate Response
    try:
        # We allow slightly more tokens for the generation buffer
        response_ids, new_history_tensor = generate_next(
            bot_input_ids, max_length=bot_input_ids.shape[-1] + 150
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Generation Error: {str(e)}")

    # 6. Decode Response
    bot_response = tokenizer.decode(response_ids, skip_special_tokens=True)

    # 7. Update Memory
    memory_db[session_id] = new_history_tensor

    return ChatResponse(response=bot_response, session_id=session_id)


@app.post("/reset")
def reset_chat(req: ResetRequest):
    """Resets the history to the initial Persona state."""
    # We don't delete the key; we reset it to the persona so the bot doesn't forget who it is.
    memory_db[req.session_id] = get_persona_ids()
    return {"message": f"MAY has refreshed the conversation for {req.session_id}"}


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
