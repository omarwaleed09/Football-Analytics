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

def generate_answer(state: AgentState) -> AgentState:
    query = state['query']
    graph_results = state.get('graph_results', '')
    vector_results = state.get('vector_results', '')

    prompt = f"""
    You are an expert football journalist.
    
    Answer this question: "{query}"
    
    Here is a STRICT list of teammates from the knowledge graph (DO NOT IGNORE):
    {graph_results}
    
    Instructions:
    - You MUST use ONLY the players listed above.
    - You MUST mention these players explicitly in your answer.
    - DO NOT add any players that are not in the list.
    - Organize the answer in a natural, engaging way (e.g., by club or context).
    - If data is limited, just use what is available.
    
    Additional context:
    {vector_results}
    
    Now write the final answer.
    """
    
    response = llm.invoke(prompt)
    
    return {**state, "final_answer": response.content.strip()}