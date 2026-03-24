import json
from backend.graph_db import FootballGraph
from langchain_core.documents import Document
from backend.memory import save_to_pinecone

def load_data():
    with open("backend/data/football_data.json") as f:
        data = json.load(f)

    graph = FootballGraph()
    documents = []

    for player in data["players"]:
        graph.add_player(
            name=player["name"],
            age=player["age"],
            nationality=player["nationality"],
            position=player["position"],
            description=player["description"]
        )
        doc = Document(
            page_content=player["description"],
            metadata={"name": player["name"],"age": player["age"] ,"nationality": player["nationality"] , "position": player["position"] ,"type": "player"}
        )
        documents.append(doc)

    for club in data["clubs"]:
        graph.add_club(
            name=club["name"],
            country=club["country"],
            city=club["city"],
            league=club["league"],
            description=club["description"]
        )
        doc = Document(
            page_content=club["description"],
            metadata={"name": club["name"], "country": club["country"] , "city": club["city"] , "league": club["league"] , "type": "club"}
        )
        documents.append(doc)

        
    for manager in data["managers"]:
        graph.add_manager(
            name=manager["name"],
            style=manager["style"],
            nationality=manager["nationality"],
            description=manager["description"]
        )
        doc = Document(
            page_content=manager["description"],
            metadata={"name": manager["name"], "style": manager["style"] , "nationality": manager["nationality"] , "type": "manager"}
        )
        documents.append(doc)


    for trophy in data["trophies"]:
        graph.add_trophy(
            name=trophy["name"],
            competition=trophy["competition"],
            description=trophy["description"]
        )
        doc = Document(
            page_content=trophy["description"],
            metadata={"name": trophy["name"], "competition": trophy["competition"] , "type": "trophy"}
        )
        documents.append(doc)


    for rel in data["relationships"]["player_clubs"]:
        graph.add_plays_for(
            player=rel["player"],
            club=rel["club"],
            since=rel["since"],
            until=rel["until"]
        )
    
    for rel in data["relationships"]["manager_clubs"]:
        graph.add_manages(
            manager=rel["manager"],
            club=rel["club"],
            since=rel["since"],
            until=rel["until"]
        )

    for rel in data["relationships"]["player_trophies"]:
        graph.add_player_won(
            player=rel["player"],
            trophy=rel["trophy"],
            year=rel["year"]
        )

    
    for rel in data["relationships"]["club_trophies"]:
        graph.add_club_won(
            club=rel["club"],
            trophy=rel["trophy"],
            year=rel["year"]
        )

        
    graph.close()
    return documents





# if __name__ == "__main__":
#     doc = load_data()
#     print(f"✅ Loaded data and stored in Neo4j! Now saving descriptions to Pinecone...")
#     save_to_pinecone(documents=doc)
