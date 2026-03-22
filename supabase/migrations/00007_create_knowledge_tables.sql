-- ============================================================
-- Migration: 00007_create_knowledge_tables.sql
-- Purpose:   Medical RAG knowledge base: collections, source
--            documents, and vector-embedded chunks.
-- Depends:   00002_create_core_tables.sql
-- Idempotent: IF NOT EXISTS throughout; pgvector extension is
--            enabled via CREATE EXTENSION IF NOT EXISTS.
-- ============================================================

-- ============================================================
-- Enable pgvector extension
-- ============================================================
CREATE EXTENSION IF NOT EXISTS vector;

-- ============================================================
-- knowledge_collections
-- ============================================================
CREATE TABLE IF NOT EXISTS knowledge_collections (
    id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid        NOT NULL
        REFERENCES organizations (id) ON DELETE CASCADE,
    name            text        NOT NULL,
    description     text,
    -- Medical specialty this collection covers: cardiology, neurology, etc.
    specialty       text,
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE  knowledge_collections            IS 'Logical groupings of knowledge documents by medical specialty or category.';
COMMENT ON COLUMN knowledge_collections.specialty  IS 'Medical specialty label (cardiology, neurology, general, etc.) for targeted RAG retrieval.';

CREATE INDEX IF NOT EXISTS idx_knowledge_collections_organization_id
    ON knowledge_collections (organization_id);

-- ============================================================
-- knowledge_documents
-- ============================================================
CREATE TABLE IF NOT EXISTS knowledge_documents (
    id              uuid                    PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid                    NOT NULL
        REFERENCES organizations (id) ON DELETE CASCADE,
    collection_id   uuid
        REFERENCES knowledge_collections (id) ON DELETE SET NULL,
    title           text                    NOT NULL,
    source_type     knowledge_source_enum   NOT NULL,
    -- S3 path for uploads; canonical URL for web sources.
    source_ref      text                    NOT NULL,
    -- Medical specialty for this document (may differ from collection).
    specialty       text,
    -- Clinical evidence grade: Level I (RCT), Level II, Expert Opinion, etc.
    evidence_level  text,
    status          document_status_enum    NOT NULL DEFAULT 'pending',
    -- Document version for re-ingestion tracking.
    version         integer                 NOT NULL DEFAULT 1,
    -- JSONB: file_size_bytes, page_count, language, publication_date, authors.
    metadata        jsonb                   NOT NULL DEFAULT '{}',
    created_at      timestamptz             NOT NULL DEFAULT now(),
    updated_at      timestamptz             NOT NULL DEFAULT now(),
    -- Soft delete; chunks are retained but excluded from retrieval.
    deleted_at      timestamptz
);

COMMENT ON TABLE  knowledge_documents                IS 'Source documents for the medical RAG pipeline (clinical guidelines, protocols, drug databases).';
COMMENT ON COLUMN knowledge_documents.source_ref     IS 'S3 object key for uploads; canonical URL for web-sourced documents.';
COMMENT ON COLUMN knowledge_documents.evidence_level IS 'Clinical evidence grade: Level I (RCT/Meta-analysis), Level II (Cohort), Expert Opinion, etc.';
COMMENT ON COLUMN knowledge_documents.version        IS 'Monotonically increasing version counter. Incremented on re-ingestion.';
COMMENT ON COLUMN knowledge_documents.deleted_at     IS 'Soft delete timestamp. Deleted documents are excluded from vector search.';

CREATE INDEX IF NOT EXISTS idx_knowledge_documents_organization_id
    ON knowledge_documents (organization_id);

CREATE INDEX IF NOT EXISTS idx_knowledge_documents_status
    ON knowledge_documents (status);

CREATE INDEX IF NOT EXISTS idx_knowledge_documents_specialty
    ON knowledge_documents (specialty);

-- ============================================================
-- knowledge_chunks
-- ============================================================
CREATE TABLE IF NOT EXISTS knowledge_chunks (
    id              uuid                    PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid                    NOT NULL
        REFERENCES organizations (id) ON DELETE CASCADE,
    document_id     uuid                    NOT NULL
        REFERENCES knowledge_documents (id) ON DELETE CASCADE,
    content         text                    NOT NULL,
    -- 1536-dimensional OpenAI text-embedding-3-small / ada-002 vector.
    embedding       vector(1536)            NOT NULL,
    -- Sequential position within the source document.
    chunk_index     integer                 NOT NULL,
    -- JSONB: page, section, title, source, publication_date, evidence_level.
    metadata        jsonb                   NOT NULL DEFAULT '{}',
    -- Append-only; chunks are never updated — re-ingestion creates new rows.
    created_at      timestamptz             NOT NULL DEFAULT now()
);

COMMENT ON TABLE  knowledge_chunks             IS 'Chunked text segments with 1536-dim embeddings for vector similarity search (pgvector).';
COMMENT ON COLUMN knowledge_chunks.embedding   IS '1536-dim embedding (OpenAI text-embedding-3-small or ada-002). Indexed with HNSW for ANN search.';
COMMENT ON COLUMN knowledge_chunks.chunk_index IS 'Zero-based sequential chunk position within the parent document. Used for context window assembly.';
COMMENT ON COLUMN knowledge_chunks.metadata    IS 'JSONB: {page, section, title, source, publication_date, evidence_level} for citation generation.';

CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_document_id
    ON knowledge_chunks (document_id);

CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_organization_id
    ON knowledge_chunks (organization_id);

-- HNSW index for approximate nearest-neighbor embedding search.
-- m=16, ef_construction=64 are balanced defaults; tune at scale.
CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_embedding_hnsw
    ON knowledge_chunks
    USING hnsw (embedding vector_cosine_ops)
    WITH (m = 16, ef_construction = 64);
