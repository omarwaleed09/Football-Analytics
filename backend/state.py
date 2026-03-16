from typing import TypedDict, List
class AgentState(TypedDict):
    query: str
    entities: List[str]
    search_type: str
    graph_results: str
    vector_results: str
    final_answer: str