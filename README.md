# 精读英语小程序前端

这是 uni-app 前端项目。通用 Laravel API 位于同级目录 `../精读英语后端/`，是独立 Git 仓库。

H5 本地预览默认请求 `http://127.0.0.1:8000/api/v1`。先在后端目录运行 `powershell -ExecutionPolicy Bypass -File .\scripts\start-backend.ps1`，再运行小程序的 H5 预览。需要换 API 地址时设置 `VITE_API_BASE_URL`。

目前首页推荐文章和“轻松阅读”列表、详情及其词汇/语法/阅读题已接入一篇后端测试内容；外刊书架、独立单词、独立语法和拼句仍使用静态数据。阅读完成、收藏和词汇学习记录暂存在本地，尚未按登录账号同步。首页可进入“我的”和微信登录页；小程序通过 `uni.login` 获取 code，向 `POST /api/v1/auth/wechat` 提交 `{code}`，保存后端签发的登录令牌。首次登录必须在资料页填写昵称，不能跳过；头像可选，之后可从“我的”编辑。头像上传与昵称保存分别调用 `POST /api/v1/auth/avatar`、`PATCH /api/v1/auth/profile`。进入“我的”会通过 `GET /api/v1/auth/me` 校验登录状态；退出登录会调用 `POST /api/v1/auth/logout`。H5 仅用于预览页面，微信登录需在小程序内测试。微信开发者工具访问本地 API 时，需将 `VITE_API_BASE_URL` 指向本机后端地址，并按测试环境设置请求、上传域名校验；真机或发布环境需改用可访问的 HTTPS API 域名，不能使用 `127.0.0.1`。
