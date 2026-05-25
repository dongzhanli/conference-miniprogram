const Service = require('node-windows').Service;

const svc = new Service({
 name: 'ConferenceBackend',
 description: '会议报名小程序后端服务',
 script: 'C:\\conference-miniprogram\\backend\\src\\app.js'
});

svc.on('install', () => {
 svc.start();
 console.log('服务安装成功，已启动');
});

svc.install();