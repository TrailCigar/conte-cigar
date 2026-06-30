#!/bin/bash
# ============================================
# Conte Cigar Admin System - 启动脚本
# 在项目目录下直接执行：bash contecigar.sh
# 端口：3001
# ============================================

set -e

# 自动取脚本所在目录作为项目根目录（放哪都能跑）
APP_DIR="$(cd "$(dirname "$0")" && pwd)"
APP_NAME="admin-system"
PORT=3001

# 颜色
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log_info()  { echo -e "${GREEN}[INFO]${NC}  $1"; }
log_warn()  { echo -e "${YELLOW}[WARN]${NC}  $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

# ---------- 检查依赖 ----------
check_deps() {
    if ! command -v node &> /dev/null; then
        log_error "Node.js 未安装，请先安装 Node.js 18+"
        exit 1
    fi

    NODE_VER=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_VER" -lt 16 ]; then
        log_warn "Node.js 版本较低 ($(node -v))，建议升级到 18+"
    fi
    log_info "Node.js $(node -v)"

    if ! command -v npm &> /dev/null; then
        log_error "npm 未安装"
        exit 1
    fi
    log_info "npm $(npm -v)"
}

# ---------- 安装依赖 ----------
install_deps() {
    cd "$APP_DIR"

    if [ ! -f "package.json" ]; then
        log_error "当前目录未找到 package.json: $APP_DIR"
        log_info "请在项目根目录执行此脚本"
        exit 1
    fi

    if [ ! -d "node_modules" ]; then
        log_info "正在安装依赖..."
        npm install --production
        log_info "依赖安装完成"
    else
        log_info "node_modules 已存在，跳过安装"
    fi
}

# ---------- 检查端口 ----------
check_port() {
    if ss -tlnp | grep -q ":$PORT "; then
        log_warn "端口 $PORT 已被占用："
        ss -tlnp | grep ":$PORT "
        read -p "是否终止占用进程后继续？(y/n) " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            PID=$(ss -tlnp | grep ":$PORT " | grep -oP 'pid=\K[0-9]+' | head -1)
            if [ -n "$PID" ]; then
                kill -9 "$PID"
                log_info "已终止 PID $PID"
            fi
        else
            log_info "已取消"
            exit 0
        fi
    fi
}

# ---------- 启动应用 ----------
start_app() {
    cd "$APP_DIR"

    # 确保 JWT_SECRET 已设置
    if [ -z "$JWT_SECRET" ]; then
        export JWT_SECRET="contecigar-jwt-secret-$(date +%s | sha256sum | base64 | head -c 32)"
        log_warn "JWT_SECRET 未设置，已自动生成临时密钥（生产环境请设置为固定值）"
    fi

    export PORT=$PORT
    export NODE_ENV=production

    # 优先使用 PM2
    if command -v pm2 &> /dev/null; then
        log_info "使用 PM2 启动..."

        # 检查是否已在运行
        if pm2 list | grep -q "$APP_NAME"; then
            log_info "$APP_NAME 已在运行，执行 reload..."
            pm2 reload "$APP_NAME"
        elif [ -f "ecosystem.config.js" ]; then
            # 用 --watch 之外的默认配置启动即可，cwd 由 ecosystem.config.js 自己指定
            pm2 start ecosystem.config.js
        else
            pm2 start server/server.js --name "$APP_NAME"
        fi

        pm2 save
        log_info "PM2 启动完成"
        pm2 list
    else
        log_warn "PM2 未安装，使用 nohup 启动（不推荐用于生产）"
        log_info "安装 PM2: npm install -g pm2"

        nohup node server/server.js > "$APP_DIR/nohup.log" 2>&1 &
        APP_PID=$!
        echo $APP_PID > "$APP_DIR/app.pid"
        log_info "应用已启动，PID: $APP_PID"

        sleep 2
        if kill -0 "$APP_PID" 2>/dev/null; then
            log_info "应用运行正常 ✓"
        else
            log_error "应用启动失败，查看日志: cat $APP_DIR/nohup.log"
            exit 1
        fi
    fi
}

# ---------- 启用 SELinux（Rocky Linux） ----------
fix_selinux() {
    if command -v getenforce &> /dev/null; then
        SELINUX_STATUS=$(getenforce)
        if [ "$SELINUX_STATUS" != "Disabled" ]; then
            log_info "检测到 SELinux ($SELINUX_STATUS)，配置 nginx 网络权限..."
            sudo setsebool -P httpd_can_network_connect 1 2>/dev/null || true
            log_info "SELinux 配置完成"
        fi
    fi
}

# ---------- 重载 nginx ----------
reload_nginx() {
    if command -v nginx &> /dev/null; then
        log_info "重载 nginx..."
        sudo nginx -t && sudo nginx -s reload
        log_info "nginx 重载完成"
    fi
}

# ========== 主流程 ==========
echo ""
echo "  🍃  Conte Cigar Admin System"
echo "  ============================"
echo "  项目路径: $APP_DIR"
echo ""

check_deps
install_deps
check_port
start_app
fix_selinux
reload_nginx

echo ""
log_info "========================================"
log_info "  部署完成！"
log_info "  项目路径: $APP_DIR"
log_info "  端口:     $PORT"
log_info "  管理后台: http://域名/ingo/login"
log_info "  公开网站: http://域名/"
log_info "  应用日志: pm2 logs $APP_NAME"
log_info "========================================"
echo ""
