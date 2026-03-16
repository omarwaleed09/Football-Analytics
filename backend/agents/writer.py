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
You are an expert football journalist and analytics expert.
Answer this question: "{query}"

Facts from the knowledge graph:
{graph_results}

Context and descriptions:
{vector_results}

Write a rich, engaging answer like a football journalist.
Use the graph facts for accuracy and the context for depth.
If some information is missing, work with what you have.
"""
    
    response = llm.invoke(prompt)
    
    return {**state, "final_answer": response.content.strip()}