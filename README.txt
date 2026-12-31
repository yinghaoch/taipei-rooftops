台北自由漫遊 — 瀏覽器遊戲原型

開啟 index.html 即可遊玩，建議使用最新版 Chrome 或 Edge，並使用鍵盤與滑鼠。
起點資料已內建；離開起點時需要連網，遊戲會透過 OpenFreeMap 的 OpenMapTiles 分區載入周邊街道與建築，並從 esm.sh 載入開源圖磚解析程式。
載入前無法進入該區；如果資料服務或網路失敗，畫面會提示，可按 T 重試。
點擊「進入台北」後點擊畫面可鎖定滑鼠；按 Esc 可解除鎖定。若瀏覽器不允許鎖定，可按住滑鼠左鍵拖曳視角。

WASD 移動；滑鼠旋轉視角（向上移動可仰望天空）；Shift 奔跑；空白鍵跳躍。
在空中靠近牆面時按空白鍵可牆跳；轉向牆面並持續靠近，可反覆牆跳到屋頂。
靠近移動中的車輛按 F，角色會走向車門並上車；駕車時 W/S 加速/倒車、A/D 轉向，再按 F 下車。
M 開啟或關閉大地圖（觀看地圖時遊戲暫停），R 可回到起點。
大地圖顯示目前附近已載入的街區，地圖和街邊路牌會顯示 OpenStreetMap 中有記錄的道路名稱。

遊戲從台北 101 周邊出發，可隨移動連網載入台北其他區域。地圖完整性、路名及載入速度取決於 OpenStreetMap 的資料和服務狀態；目前仍是原型，並非完整的 GTA 遊戲。
街道與建築輪廓來自 OpenStreetMap，建築高度、外觀、交通及行人為遊戲化簡化；河流、地形、高架道路和地下通道尚未完整模擬。
主角是參考提供的照片製作的簡化 3D 棕色垂耳狗玩偶。
車輛是受真實車款啟發的簡化造型，並非原廠模型或官方授權產品。
地圖資料 © OpenStreetMap 貢獻者，依 ODbL 授權：https://www.openstreetmap.org/copyright
連網圖磚：OpenFreeMap、© OpenMapTiles、資料來自 OpenStreetMap：https://openfreemap.org/
map.osm 為原始資料；map-data.js 為本遊戲篩選轉換後的資料，可使用 prepare-map.ps1 重新產生。
Three.js 使用 MIT 授權，詳見 THREE-LICENSE.txt。
