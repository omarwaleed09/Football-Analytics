from neo4j import GraphDatabase , TrustAll
from neo4j.debug import watch  
from dotenv import load_dotenv
import os

load_dotenv()

class FootballGraph:

    def __init__(self):
        uri = os.getenv("NEO4J_URI")
        username = os.getenv("NEO4J_USERNAME")
        password = os.getenv("NEO4J_PASSWORD")
        self.driver = GraphDatabase.driver(uri, auth=(username, password))
        print("✅ Connected to Neo4j!")

    def close(self):
        self.driver.close()
        print("🔒 Neo4j connection closed.")

    def _run(self, query, **params):
        with self.driver.session() as session:
            result = session.run(query, **params)
            return [r.data() for r in result]

    # ── ADD NODES ──────────────────────────────────────────

    def add_player(self, name, age, nationality, position, description):
        query = """
            MERGE (p:Player {name: $name})
            ON CREATE SET p.age = $age,
                    p.nationality = $nationality,
                    p.position = $position,
                    p.description = $description
        """
        self._run(query ,name=name, age=age, nationality=nationality, position=position, description=description)

    def add_club(self, name, country, city, league, description):
        query = """
            MERGE (c:Club {name: $name})
            ON CREATE SET c.country = $country, 
                    c.city = $city, 
                    c.league = $league, 
                    c.description = $description
        """
        self._run(query, name=name, country=country, city=city, league=league, description=description)
        pass

    def add_manager(self, name, nationality, style, description):
        query = """
            MERGE (m:Manager {name: $name})
            ON CREATE SET m.nationality = $nationality,
                    m.style = $style,
                    m.description = $description
        """
        self._run(query , name=name, nationality=nationality, style=style, description=description)
        pass

    def add_trophy(self, name, competition, description):
        query = """
            MERGE (t:Trophy {name: $name})
            ON CREATE SET t.competition = $competition,
                    t.description = $description
        """
        self._run(query , name=name , competition=competition, description=description)
        pass

    # ── ADD RELATIONSHIPS ──────────────────────────────────

    def add_plays_for(self, player, club, since, until):
        query = """
            MATCH (p:Player {name: $player}), (c:Club {name: $club})
            MERGE (p)-[r:PLAYS_FOR]->(c)
            ON CREATE SET r.since = $since, r.until = $until
        """
        self._run(query, player=player, club=club, since=since, until=until)
        pass

    def add_manages(self, manager, club, since, until):
        query = """
            MATCH (p:Manager {name: $manager}), (c:Club {name: $club})
            MERGE (p)-[r:MANAGES]->(c)
            ON CREATE SET r.since = $since, r.until = $until
        """
        self._run(query, manager=manager, club=club, since=since, until=until)
        pass

    def add_player_won(self, player, trophy, year):
        query = """
            MATCH (p:Player {name: $player}), (t:Trophy {name: $trophy})
            MERGE (p)-[r:WON]->(t)
            ON CREATE SET r.year = $year    
        """
        self._run(query, player=player, trophy=trophy, year=year)
        pass

    def add_club_won(self, club, trophy, year):
        query = """
            MATCH (c:Club {name: $club}), (t:Trophy {name: $trophy})
            MERGE (c)-[r:WON]->(t)
            ON CREATE SET r.year = $year            
        """
        self._run(query, club=club, trophy=trophy, year=year)
        pass

    # ── QUERIES ────────────────────────────────────────────

    def find_player_clubs(self, player_name):
        query = """
            MATCH (p:Player {name: $player_name})-[:PLAYS_FOR]->(c:Club)
            RETURN c.name AS club
        """
        return self._run(query, player_name=player_name)

    def find_club_players(self, club_name):
        query= """
            MATCH (p:Player)-[:PLAYS_FOR]->(c:Club {name: $club_name})
            RETURN p.name AS player
        """
        return self._run(query, club_name=club_name)


    def find_teammates(self, player_name):
        query = """
            MATCH (p:Player {name: $player_name})-[:PLAYS_FOR]->(c:Club)<-[:PLAYS_FOR]-(teammate:Player)
            RETURN teammate.name AS teammate  
        """
        return self._run(query, player_name=player_name)
    

    def find_manager_players(self, manager_name):
        query = """
            MATCH (m:Manager {name: $manager_name})-[:MANAGES]->(c:Club)<-[:PLAYS_FOR]-(p:Player)
            RETURN p.name AS player
        """
        return self._run(query, manager_name=manager_name)

    def shortest_path(self, player1, player2):
        query = """
            MATCH (p1:Player {name: $player1}), (p2:Player {name: $player2})
            MATCH path = shortestPath((p1)-[*]-(p2))
            RETURN [n IN nodes(path) | n.name] AS connection
        """
        return self._run(query, player1=player1, player2=player2)

    def search_node(self, name):
        query = """
            MATCH (n {name: $name})
            RETURN labels(n) AS type, n.description AS description
        """
        return self._run(query, name=name)