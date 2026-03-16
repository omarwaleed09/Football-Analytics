from langchain_groq import ChatGroq
from backend.state import AgentState
from dotenv import load_dotenv
import os
import json

load_dotenv()

llm = ChatGroq(
    model="llama-3.1-8b-instant",
    api_key=os.getenv("GROQ_API_KEY"),
    temperature=0
)

def analyze_query(state: AgentState) -> AgentState:
    query=state['query']
    prompt = f"""
    You are a football analytics assistant.
    Analyze this question: "{query}"

    Extract:
    1. entities — list of player/club/manager names mentioned
    2. search_type — one of: "graph", "vector", "both"

    Rules for search_type:
    - "graph"  → questions about relationships, connections, teammates, history, path
    - "vector" → questions about style, description, comparison, best, special
    - "both"   → questions needing both facts and descriptive context

    Respond ONLY in this JSON format, no extra text:
    {{
        "entities": ["name1", "name2"],
        "search_type": "graph"
    }}
    """
    
    response = llm.invoke(prompt)
    try:
      analysis = json.loads(response.content)
    except json.JSONDecodeError:
      analysis = {"entities": [], "search_type": "both"}
    
    state['entities'] = analysis.get('entities', [])
    state['search_type'] = analysis.get('search_type', 'both')
    
    return state