# AISP 部署指南

## 📋 文档信息

| 属性 | 内容 |
|------|------|
| **版本** | 1.0.0 |
| **最后更新** | 2026-01-21 |
| **适用环境** | 开发/测试/生产 |

---

## 🏗️ 架构概览

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend       │    │   AI Service    │
│   (React)       │◄──►│   (Node.js)     │◄──►│   (Python)      │
│   Port: 3000    │    │   Port: 3001    │    │   Port: 8000    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 │
                    ┌─────────────────┐
                    │   Database      │
                    │   (PostgreSQL)  │
                    │   Port: 5432    │
                    └─────────────────┘
                         │
                    ┌─────────────────┐
                    │   Cache         │
                    │   (Redis)       │
                    │   Port: 6379    │
                    └─────────────────┘
```

---

## 📋 系统要求

### 硬件要求

| 环境 | CPU | 内存 | 存储 | 网络 |
|-----|-----|------|------|------|
| **开发** | 2核 | 4GB | 50GB | 10Mbps |
| **测试** | 4核 | 8GB | 100GB | 50Mbps |
| **生产** | 8核+ | 16GB+ | 500GB+ | 100Mbps+ |

### 软件要求

| 组件 | 版本 | 描述 |
|-----|------|------|
| **Node.js** | 18.0+ | JavaScript运行时 |
| **Python** | 3.11+ | Python运行时 |
| **PostgreSQL** | 13+ | 主数据库 |
| **Redis** | 6+ | 缓存和会话存储 |
| **Docker** | 20.10+ | 容器化部署 |

---

## 🚀 快速部署

### 使用Docker Compose（推荐）

#### 1. 环境准备

```bash
# 克隆项目
git clone https://github.com/your-org/aisp.git
cd aisp

# 创建环境文件
cp docker/.env.example docker/.env
```

#### 2. 配置环境变量

编辑 `docker/.env` 文件：

```bash
# Database
POSTGRES_DB=aisp_db
POSTGRES_USER=aisp_user
POSTGRES_PASSWORD=your_secure_password_here

# Redis
REDIS_PASSWORD=your_redis_password

# JWT Secret (生产环境请使用强密码)
JWT_SECRET=your_very_secure_jwt_secret_here_change_in_production

# OpenAI API (如果使用)
OPENAI_API_KEY=your_openai_api_key

# 其他配置...
```

#### 3. 启动服务

```bash
# 启动所有服务
docker-compose -f docker/docker-compose.yml up -d

# 查看服务状态
docker-compose -f docker/docker-compose.yml ps

# 查看日志
docker-compose -f docker/docker-compose.yml logs -f
```

#### 4. 验证部署

```bash
# 检查服务健康状态
curl http://localhost:3001/health
curl http://localhost:8000/api/v1/health

# 检查数据库连接
docker-compose -f docker/docker-compose.yml exec postgres psql -U aisp_user -d aisp_db -c "SELECT version();"
```

### 手动部署

#### 1. 数据库部署

```bash
# 安装PostgreSQL
sudo apt update
sudo apt install postgresql postgresql-contrib

# 创建数据库和用户
sudo -u postgres psql
```

```sql
-- 在PostgreSQL中执行
CREATE DATABASE aisp_db;
CREATE USER aisp_user WITH ENCRYPTED PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE aisp_db TO aisp_user;
```

#### 2. Redis部署

```bash
# 安装Redis
sudo apt install redis-server

# 配置Redis (可选)
sudo vim /etc/redis/redis.conf
# 设置密码等安全配置

# 启动Redis
sudo systemctl start redis-server
sudo systemctl enable redis-server
```

#### 3. 后端服务部署

```bash
# 安装Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# 部署后端服务
cd backend
npm ci --production
npm run build

# 配置环境变量
cp .env.example .env
vim .env  # 编辑配置

# 启动服务
npm start
```

#### 4. AI服务部署

```bash
# 安装Python
sudo apt install python3.11 python3.11-venv

# 部署AI服务
cd ../python
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# 配置环境变量
cp .env.example .env
vim .env  # 编辑配置

# 启动服务
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

---

## 📊 性能指标

- **响应时间**: API响应 < 500ms，AI响应 < 3000ms
- **并发支持**: 支持100+并发会话
- **可用性**: 99.9% SLA
- **数据完整性**: 100% 训练数据不丢失

---

**部署版本**: v1.0.0
**最后更新**: 2026-01-21
