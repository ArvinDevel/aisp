-- AISP Database Migration Script
-- Creates all necessary tables for the AI Standardized Patient system

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'student',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Training sessions table
CREATE TABLE IF NOT EXISTS training_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    variant_id VARCHAR(255),
    task_id VARCHAR(255),
    status VARCHAR(50) DEFAULT 'initialized' CHECK (status IN ('initialized', 'in_progress', 'completed', 'ended_early', 'aborted')),
    soap_stage CHAR(1) DEFAULT 'S' CHECK (soap_stage IN ('S', 'O', 'A', 'P')),
    turn_count INTEGER DEFAULT 0,
    duration_seconds INTEGER DEFAULT 0,
    start_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    end_time TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Training messages table
CREATE TABLE IF NOT EXISTS training_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES training_sessions(id) ON DELETE CASCADE,
    sender VARCHAR(20) NOT NULL CHECK (sender IN ('student', 'patient', 'system')),
    message_type VARCHAR(50) NOT NULL,
    content TEXT NOT NULL,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Score records table
CREATE TABLE IF NOT EXISTS score_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES training_sessions(id) ON DELETE CASCADE,
    dimension VARCHAR(100) NOT NULL,
    score INTEGER NOT NULL CHECK (score >= 0 AND score <= 100),
    feedback TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Case variants table (for storing patient cases)
CREATE TABLE IF NOT EXISTS case_variants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    template_id VARCHAR(255) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    patient_info JSONB NOT NULL,
    personality JSONB NOT NULL,
    medical_info JSONB NOT NULL,
    history_elements JSONB DEFAULT '[]'::jsonb,
    difficulty_level INTEGER DEFAULT 1 CHECK (difficulty_level >= 1 AND difficulty_level <= 5),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_training_sessions_student_id ON training_sessions(student_id);
CREATE INDEX IF NOT EXISTS idx_training_sessions_status ON training_sessions(status);
CREATE INDEX IF NOT EXISTS idx_training_messages_session_id ON training_messages(session_id);
CREATE INDEX IF NOT EXISTS idx_training_messages_created_at ON training_messages(created_at);
CREATE INDEX IF NOT EXISTS idx_score_records_session_id ON score_records(session_id);
CREATE INDEX IF NOT EXISTS idx_score_records_dimension ON score_records(dimension);
CREATE INDEX IF NOT EXISTS idx_case_variants_template_id ON case_variants(template_id);
CREATE INDEX IF NOT EXISTS idx_case_variants_active ON case_variants(is_active);

-- Insert some sample case variants
INSERT INTO case_variants (id, template_id, title, description, patient_info, personality, medical_info, difficulty_level) VALUES
(uuid_generate_v4(), 'diabetes_case_001', '2型糖尿病病例', '典型2型糖尿病患者，主诉多饮多尿', 
'{"name": "张三", "age": 52, "gender": "male", "chief_complaint": "多饮、多食、多尿2月余", "occupation": "教师"}',
'{"baseline_emotion": "cooperative", "anxiety_level": 0.4, "cooperation_level": 0.8, "communication_style": "detailed"}',
'{"diagnosis": "2型糖尿病", "key_symptoms": ["多饮", "多尿", "多食"], "complications": []}',
1),
(uuid_generate_v4(), 'chest_pain_case_002', '胸痛病例', '主诉胸痛胸闷，需要排除心脏问题', 
'{"name": "李四", "age": 45, "gender": "male", "chief_complaint": "胸痛胸闷2周", "occupation": "司机"}',
'{"baseline_emotion": "anxious", "anxiety_level": 0.7, "cooperation_level": 0.9, "communication_style": "brief"}',
'{"diagnosis": "不稳定心绞痛", "key_symptoms": ["胸痛", "胸闷", "气短"], "risk_factors": ["吸烟", "高血压家族史"]}',
2);

-- Insert sample users
INSERT INTO users (id, email, password_hash, full_name, role) VALUES
(uuid_generate_v4(), 'student@aisp.com', '$2b$12$example_hash', '测试学生', 'student'),
(uuid_generate_v4(), 'teacher@aisp.com', '$2b$12$example_hash', '测试教师', 'teacher');

COMMIT;