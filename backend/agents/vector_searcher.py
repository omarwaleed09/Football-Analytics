import json
from backend.state import AgentState
from backend.memory import search_pinecone


def vector_search(state: AgentState) -> AgentState:
  query = state['query']
  results=search_pinecone(query)
  formatted = "\n".join([
          f"- {doc.metadata.get('name', 'Unknown')} ({doc.metadata.get('type', 'Unknown')}): {doc.page_content}"
          for doc in results
      ])

  return {**state, "vector_results": formatted}
