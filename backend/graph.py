from langgraph.graph import StateGraph, END
from backend.state import AgentState
from backend.agents.query_analyzer import analyze_query
from backend.agents.graph_searcher import graph_search
from backend.agents.vector_searcher import vector_search
from backend.agents.writer import generate_answer

def route(state: AgentState) -> str:
    if state['search_type'] == 'graph':
        return 'graph_search'
    elif state['search_type'] == 'vector':
        return 'vector_search'
    else:
        return 'both'  

def route_after_graph(state: AgentState) -> str:
    if state['search_type'] == 'both':
        return 'vector_search'
    return 'generate_answer'

def build_graph():
  graph = StateGraph(AgentState)


  graph.add_node("analyze_query", analyze_query)
  graph.add_node("graph_search", graph_search)
  graph.add_node("vector_search", vector_search)
  graph.add_node("generate_answer", generate_answer)


  graph.set_entry_point("analyze_query")
  graph.add_conditional_edges(
      "analyze_query",
      route,
      {
          "graph_search":  "graph_search",
          "vector_search": "vector_search",
          "both":          "graph_search",
      }
  )

  graph.add_conditional_edges(
      "graph_search",
      route_after_graph,
      {
          "vector_search": "vector_search",
          "generate_answer": "generate_answer"
      }
  )


  graph.add_edge("vector_search", "generate_answer")
  graph.add_edge("generate_answer", END)
  
  return graph.compile()

app = build_graph()
