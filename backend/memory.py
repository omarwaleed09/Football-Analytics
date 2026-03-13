import os
from dotenv import load_dotenv
from pinecone import Pinecone
from langchain_pinecone import PineconeVectorStore
from langchain_huggingface import HuggingFaceEmbeddings

load_dotenv()


embeddings = HuggingFaceEmbeddings(model_name="sentence-transformers/all-mpnet-base-v2")

pc = Pinecone(api_key=os.getenv("PINECONE_API_KEY"))
index = pc.Index("football-memory")

vector_store = PineconeVectorStore(
    index=index,
    embedding=embeddings,
)

def save_to_pinecone(documents: list):
    vector_store.add_documents(documents)
    print(f"✅ Stored {len(documents)} descriptions in Pinecone!")
    pass


def search_pinecone(query: str, k: int = 3):
    # TODO: search Pinecone for similar text
    # return top k results
    results = vector_store.similarity_search(query, k=k)
    return results
