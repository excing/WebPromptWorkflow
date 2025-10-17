# 安装和部署指南

## 系统要求

- 现代浏览器（Chrome 90+, Firefox 88+, Safari 14+）
- 支持 ES6、Fetch API、ReadableStream
- 支持 localStorage

## 本地开发

### 方式 1：使用 Python
```bash
# Python 3
python -m http.server 8000

# Python 2
python -m SimpleHTTPServer 8000
```

然后访问 `http://localhost:8000`

### 方式 2：使用 Node.js
```bash
# 安装 http-server
npm install -g http-server

# 启动服务器
http-server

# 或使用 npx
npx http-server
```

### 方式 3：使用 VS Code Live Server
1. 安装 Live Server 扩展
2. 右键点击 `index.html`
3. 选择 "Open with Live Server"

### 方式 4：直接打开
在浏览器中直接打开 `index.html` 文件（某些功能可能受限）

## 部署到生产环境

### 部署到 GitHub Pages

1. 创建 GitHub 仓库
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/username/repo.git
git push -u origin main
```

2. 在 GitHub 仓库设置中启用 Pages
   - Settings → Pages
   - Source: main branch
   - 保存

3. 访问 `https://username.github.io/repo`

### 部署到 Netlify

1. 连接 GitHub 仓库
2. 构建设置：
   - Build command: (留空)
   - Publish directory: ./
3. 部署

### 部署到 Vercel

1. 导入项目
2. 框架：Other
3. 部署

### 部署到自建服务器

#### 使用 Nginx
```nginx
server {
    listen 80;
    server_name example.com;

    location / {
        root /var/www/pwf4;
        try_files $uri $uri/ /index.html;
    }

    # 启用 HTTPS
    listen 443 ssl;
    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;
}
```

#### 使用 Apache
```apache
<VirtualHost *:80>
    ServerName example.com
    DocumentRoot /var/www/pwf4

    <Directory /var/www/pwf4>
        Options Indexes FollowSymLinks
        AllowOverride All
        Require all granted
        
        # 启用 mod_rewrite
        <IfModule mod_rewrite.c>
            RewriteEngine On
            RewriteBase /
            RewriteRule ^index\.html$ - [L]
            RewriteCond %{REQUEST_FILENAME} !-f
            RewriteCond %{REQUEST_FILENAME} !-d
            RewriteRule . /index.html [L]
        </IfModule>
    </Directory>
</VirtualHost>
```

#### 使用 Docker
```dockerfile
FROM nginx:alpine

COPY . /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

构建和运行：
```bash
docker build -t pwf4 .
docker run -p 80:80 pwf4
```

## 配置

### 环境变量
应用不需要环境变量配置，所有配置都在应用界面中进行。

### API 配置
1. 打开应用
2. 点击"全局配置"
3. 输入 OpenAI API Key
4. 配置 Base URL（可选）
5. 保存

### CORS 配置
如果 API 调用失败，可能需要配置 CORS。

**注意**：OpenAI API 已支持 CORS，通常不需要额外配置。

## 安全建议

### 1. 使用 HTTPS
```bash
# 使用 Let's Encrypt 获取免费证书
certbot certonly --standalone -d example.com
```

### 2. 设置安全头
```nginx
add_header X-Content-Type-Options "nosniff";
add_header X-Frame-Options "SAMEORIGIN";
add_header X-XSS-Protection "1; mode=block";
add_header Referrer-Policy "strict-origin-when-cross-origin";
```

### 3. 启用 CSP
```nginx
add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://api.openai.com;";
```

### 4. 定期备份
```bash
# 定期备份用户数据
tar -czf backup-$(date +%Y%m%d).tar.gz /var/www/pwf4
```

## 性能优化

### 1. 启用 Gzip 压缩
```nginx
gzip on;
gzip_types text/plain text/css text/javascript application/json;
gzip_min_length 1000;
```

### 2. 缓存静态资源
```nginx
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}
```

### 3. 使用 CDN
将静态资源部署到 CDN（如 Cloudflare、AWS CloudFront）

## 监控和日志

### 访问日志
```nginx
access_log /var/log/nginx/pwf4_access.log;
error_log /var/log/nginx/pwf4_error.log;
```

### 应用监控
- 使用 Google Analytics 跟踪用户行为
- 使用 Sentry 捕获错误
- 使用 New Relic 监控性能

## 故障排除

### 问题：应用无法加载
**解决方案**：
- 检查浏览器控制台错误
- 检查网络连接
- 清除浏览器缓存
- 尝试其他浏览器

### 问题：API 调用失败
**解决方案**：
- 检查 API Key 是否正确
- 检查 Base URL 是否正确
- 检查网络连接
- 检查 CORS 配置

### 问题：数据丢失
**解决方案**：
- 检查浏览器存储空间
- 定期导出工作流备份
- 使用云存储备份

## 升级指南

### 从旧版本升级
1. 备份当前数据
2. 下载新版本
3. 替换文件
4. 清除浏览器缓存
5. 测试功能

## 支持

- 查看 [README.md](README.md)
- 查看 [QUICKSTART.md](QUICKSTART.md)
- 查看 [docs/USAGE.md](docs/USAGE.md)
- 查看浏览器控制台错误信息

## 许可证

MIT License

---

**最后更新**：2024 年 10 月

