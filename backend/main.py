from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from backend.graph import app as foot_app
from backend.dataloader import load_data
from backend.memory import save_to_pinecone
class QueryRequest(BaseModel):
  question: str

class QueryResponse(BaseModel):
  query: str
  final_answer: str
  entities : list[str]
  search_type: str
  graph_results: str
  vector_results: str

api = FastAPI()
api.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
    allow_credentials=False,
)

@api.post("/ask", response_model=QueryResponse)
async def ask_question(request: QueryRequest):
  if not request.question.strip():
    raise HTTPException(status_code=400, detail="Question cannot be empty")
  
  initial_state = {
    "query": request.question,
    "entities": [],
    "search_type": "",
    "graph_results": "",
    "vector_results": "",
    "final_answer": ""
  }
  result = foot_app.invoke(initial_state)
  
  return QueryResponse(
    query=request.question,
    final_answer=result['final_answer'],
    entities=result['entities'],
    search_type=result['search_type'],
    graph_results=result['graph_results'],
    vector_results=result['vector_results']
  )


@api.post("/load_data")
async def load_data_endpoint(key: str):
  if key != "my-only-key":
    raise HTTPException(status_code=403, detail="Invalid key")
  doc = load_data()
  save_to_pinecone(documents=doc)
  return {"status": "Data loaded successfully"}