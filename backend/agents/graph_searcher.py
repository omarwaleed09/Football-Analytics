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
  You are a football analytics assistant with access to a graph database of players, clubs, and managers.
  For the question: "{query}", determine which graph queries to run based on the entities: {entities}.
  Use the following graph query functions:
- find_player_clubs(player_name)
- find_club_players(club_name)
- find_teammates(player_name)
- find_manager_players(manager_name)
- shortest_path(player1, player2)
- search_node(name)
respond with a JSON array of queries to run, in the format:
{
    "query_type": "find_teammates",
    "primary_entity": "Mohamed Salah"
}
Only respond with the JSON array, no extra text.
"""
  response = llm.invoke(prompt)
  try:
      analysis = json.loads(response.content)
      query_type = analysis.get("query_type", "search_node")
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
