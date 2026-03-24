from langchain_groq import ChatGroq
from backend.state import AgentState
from backend.graph_db import FootballGraph
from dotenv import load_dotenv
import os
import json

load_dotenv()
llm = ChatGroq(
    model="llama-3.1-8b-instant",
    api_key=os.getenv("GROQ_API_KEY"),
    temperature=0
)

def graph_search(state: AgentState) -> AgentState:
  query = state['query']
  entities = state['entities']

  prompt = f"""
You are a football graph database expert.
Question: "{query}"
Entities: {entities}

Choose ONE query type based on the question intent:
- find_teammates       → question asks who plays WITH a player
- find_player_clubs    → question asks which clubs a player played FOR
- find_club_players    → question asks which players played FOR a club
- find_manager_players → question asks which players played UNDER a manager
- shortest_path        → question asks to CONNECT or find path between two players
- search_node          → question asks to DESCRIBE or get general info about someone

Respond with a single JSON object, no extra text:
{{
    "query_type": "find_teammates",
    "primary_entity": "player or club or manager name here"
}}
"""
  response = llm.invoke(prompt)
  try:
      analysis = json.loads(response.content)
      if isinstance(analysis, list):
          analysis = analysis[0]

      query_type = analysis.get("query_type", "search_node")
      #query_type = analysis.get("query_type", "search_node")
      primary_entity = analysis.get("primary_entity", entities[0] if entities else "")
  except json.JSONDecodeError:
      query_type = "search_node"
      primary_entity = entities[0] if entities else ""
  
  graph = FootballGraph()
  if query_type == "find_player_clubs":
    result = graph.find_player_clubs(entities[0])
    graph.close()
  elif query_type == "find_club_players":
    result = graph.find_club_players(entities[0])
    graph.close()
  elif query_type == "find_teammates":
    result = graph.find_teammates(entities[0])
    graph.close()
  elif query_type == "find_manager_players":
    result = graph.find_manager_players(entities[0])
    graph.close()
  elif query_type == "shortest_path":
    if len(entities) >= 2:
        result = graph.shortest_path(entities[0], entities[1])
    else:
        result = "Need two players for shortest path!"
    graph.close()
  elif query_type == "search_node":
    result = graph.search_node(entities[0])
    graph.close()
  else:
    result = "Unknown query type"
    
  graph_results = json.dumps(result, indent=2) if isinstance(result, list) else str(result)
  return {**state, "graph_results": graph_results}
