# 精读英语小程序前端

这是 uni-app 前端项目。通用 Laravel API 位于同级目录 `../精读英语后端/`，是独立 Git 仓库。

H5 本地预览默认请求 `http://127.0.0.1:8000/api/v1`。先在后端目录运行 `powershell -ExecutionPolicy Bypass -File .\scripts\start-backend.ps1`，再运行小程序的 H5 预览。需要换 API 地址时设置 `VITE_API_BASE_URL`。

目前首页推荐文章和“轻松阅读”列表、详情及其词汇/语法/阅读题已接入一篇后端测试内容；外刊书架、独立单词、独立语法和拼句仍使用静态数据。阅读完成、收藏和词汇学习记录暂存在本地。首页右上角可进入“我的”和微信登录页；前端通过 `uni.login` 获取 code，向 `POST /api/v1/auth/wechat` 提交 `{code}`，预期后端返回 `{token,user:{id,name,avatarUrl}}`。后端登录接口与服务端进度同步尚待接入，因此当前不会显示假登录成功。H5 仅用于预览页面，微信登录需在小程序内测试。真机或发布环境需改用可访问的 HTTPS API 域名，不能使用 `127.0.0.1`。
