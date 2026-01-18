## 1. 架构设计

```mermaid
graph TD
    A[用户浏览器] --> B[React前端应用]
    B --> C[Supabase SDK]
    C --> D[Supabase认证服务]
    C --> E[Supabase数据库]
    C --> F[Supabase对象存储]

    subgraph "前端层"
        B
    end

    subgraph "服务层 (Supabase提供)"
        D
        E
        F
    end
```

## 2. 技术描述

* **前端**: React\@18 + tailwindcss\@3 + vite

* **初始化工具**: vite-init

* **后端**: Supabase (提供认证、数据库、文件存储)

* **视频处理**: 浏览器端HLS.js用于视频流播放

* **状态管理**: React Context + useReducer

## 3. 路由定义

| 路由                  | 用途               |
| ------------------- | ---------------- |
| /                   | 首页，显示推荐和热门录像     |
| /login              | 登录页面，用户身份验证      |
| /register           | 注册页面，新用户注册       |
| /video/:id          | 录像详情页，播放和互动      |
| /upload             | 上传页面，用户上传新录像     |
| /profile/:userId    | 用户主页，展示个人信息和上传内容 |
| /search             | 搜索页面，按关键词查找录像    |
| /category/:category | 分类页面，按游戏模式筛选     |

## 4. API定义

### 4.1 用户认证API

**用户注册**

```
POST /auth/v1/signup
```

请求参数：

| 参数名      | 参数类型   | 是否必需 | 描述         |
| -------- | ------ | ---- | ---------- |
| email    | string | true | 用户邮箱地址     |
| password | string | true | 用户密码（至少6位） |

响应示例：

```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "created_at": "2026-01-18T00:00:00Z"
  },
  "session": {
    "access_token": "eyJhbGc...",
    "refresh_token": "eyJhbGc..."
  }
}
```

**用户登录**

```
POST /auth/v1/token?grant_type=password
```

### 4.2 录像管理API

**上传录像元数据**

```
POST /rest/v1/videos
```

请求参数：

| 参数名         | 参数类型    | 是否必需  | 描述      |
| ----------- | ------- | ----- | ------- |
| title       | string  | true  | 录像标题    |
| description | string  | false | 录像描述    |
| category    | string  | true  | 游戏分类    |
| file\_path  | string  | true  | 存储文件路径  |
| duration    | integer | true  | 视频时长（秒） |

**获取录像列表**

```
GET /rest/v1/videos?select=*&order=created_at.desc
```

**点赞录像**

```
POST /rest/v1/likes
```

### 4.3 评论API

**发表评论**

```
POST /rest/v1/comments
```

**获取评论列表**

```
GET /rest/v1/comments?video_id=eq.{videoId}&order=created_at.desc
```

## 5. 数据模型

### 5.1 数据模型定义

```mermaid
erDiagram
    USERS ||--o{ VIDEOS : uploads
    USERS ||--o{ COMMENTS : writes
    USERS ||--o{ LIKES : gives
    VIDEOS ||--o{ COMMENTS : has
    VIDEOS ||--o{ LIKES : receives

    USERS {
        uuid id PK
        string email UK
        string username
        string avatar_url
        timestamp created_at
        timestamp updated_at
    }
    
    VIDEOS {
        uuid id PK
        uuid user_id FK
        string title
        text description
        string category
        string file_path
        integer duration
        integer view_count
        timestamp created_at
    }
    
    COMMENTS {
        uuid id PK
        uuid video_id FK
        uuid user_id FK
        text content
        timestamp created_at
    }
    
    LIKES {
        uuid id PK
        uuid video_id FK
        uuid user_id FK
        timestamp created_at
    }
```

### 5.2 数据定义语言

**用户表 (users)**

```sql
-- 创建用户表（Supabase自动管理，此为参考结构）
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    username VARCHAR(50) NOT NULL,
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
```

**视频表 (videos)**

```sql
-- 创建视频表
CREATE TABLE videos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(50) NOT NULL,
    file_path TEXT NOT NULL,
    duration INTEGER NOT NULL,
    view_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_videos_user_id ON videos(user_id);
CREATE INDEX idx_videos_created_at ON videos(created_at DESC);
CREATE INDEX idx_videos_category ON videos(category);

-- 设置权限
GRANT SELECT ON videos TO anon;
GRANT ALL PRIVILEGES ON videos TO authenticated;
```

**评论表 (comments)**

```sql
-- 创建评论表
CREATE TABLE comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    video_id UUID NOT NULL,
    user_id UUID NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_comments_video_id ON comments(video_id);
CREATE INDEX idx_comments_user_id ON comments(user_id);
CREATE INDEX idx_comments_created_at ON comments(created_at DESC);

-- 设置权限
GRANT SELECT ON comments TO anon;
GRANT ALL PRIVILEGES ON comments TO authenticated;
```

**点赞表 (likes)**

```sql
-- 创建点赞表
CREATE TABLE likes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    video_id UUID NOT NULL,
    user_id UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(video_id, user_id) -- 防止重复点赞
);

-- 创建索引
CREATE INDEX idx_likes_video_id ON likes(video_id);
CREATE INDEX idx_likes_user_id ON likes(user_id);

-- 设置权限
GRANT SELECT ON likes TO anon;
GRANT ALL PRIVILEGES ON likes TO authenticated;
```

### 5.3 Supabase存储桶配置

**创建存储桶用于视频文件**

```sql
-- 创建videos存储桶
INSERT INTO storage.buckets (id, name, public) VALUES ('videos', 'videos', true);

-- 设置存储桶权限
CREATE POLICY "Public access for all users" ON storage.objects
    FOR SELECT USING (bucket_id = 'videos');

CREATE POLICY "Authenticated users can upload" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'videos' AND auth.role() = 'authenticated');

CREATE POLICY "Users can delete own files" ON storage.objects
    FOR DELETE USING (bucket_id = 'videos' AND auth.uid() = (storage.foldername(name))[1]::uuid);
```

### 5.4 行级安全策略

**视频表的RLS策略**

```sql
-- 允许所有用户读取视频
CREATE POLICY "Anyone can view videos" ON videos
    FOR SELECT USING (true);

-- 只允许认证用户创建视频
CREATE POLICY "Authenticated users can create videos" ON videos
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 用户只能更新自己的视频
CREATE POLICY "Users can update own videos" ON videos
    FOR UPDATE USING (auth.uid() = user_id);

-- 用户只能删除自己的视频
CREATE POLICY "Users can delete own videos" ON videos
    FOR DELETE USING (auth.uid() = user_id);
```

