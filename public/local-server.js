// 单机体验版：在浏览器里模拟服务器，对手是电脑
// 只在打包出来的单文件版本里使用（见 tools/build-standalone.js）
'use strict';
(function () {
  const { E, B, C } = window.QSGame;
  const META = { emperors: C.EMPERORS, keywords: C.KEYWORDS, dynasties: C.DYNASTIES };
  const randEmp = () => C.EMPERORS[Math.floor(Math.random() * C.EMPERORS.length)].id;

  window.QS_LOCAL = {
    connect(emit) {
      const room = { code: '练习', slots: [null, null], game: null, botTimer: null };
      const out = (m) => setTimeout(() => emit(m), 0);
      const info = () => ({
        code: room.code, vsBot: true,
        status: room.game ? (room.game.over ? 'over' : 'playing') : 'lobby',
        players: room.slots.map(s => s && { name: s.name, emperorId: s.emperorId, connected: true, bot: s.bot, rematch: s.rematch }),
      });
      const broadcast = (fx = []) => {
        out({ t: 'room', room: info(), you: 0 });
        if (room.game) out({ t: 'state', view: E.view(room.game, 0), fx });
      };

      function scheduleBot() {
        const g = room.game;
        if (!g || g.over || room.botTimer || g.current !== 1) return;
        room.botTimer = setTimeout(() => {
          room.botTimer = null;
          if (room.game !== g || g.over) return;
          try { E.apply(g, 1, B.nextAction(g, 1)); } catch (e) { try { E.apply(g, 1, { t: 'end' }); } catch (_) {} }
          broadcast(E.takeFx(g));
          scheduleBot();
        }, g.phase === 'draw' ? 800 : 650);
      }

      function handle(m) {
        try {
          if (m.t === 'create' || m.t === 'join') {
            room.slots = [
              { name: String(m.name || '你').slice(0, 12), emperorId: null, rematch: false, bot: false },
              { name: '电脑', emperorId: randEmp(), rematch: false, bot: true },
            ];
            room.game = null;
            out({ t: 'joined', code: room.code, you: 0, token: 'local', meta: META });
            broadcast();
          } else if (m.t === 'pick') {
            room.slots[0].emperorId = m.emperorId;
            room.game = E.newGame(room.slots.map(s => ({ name: s.name, emperorId: s.emperorId })));
            broadcast(E.takeFx(room.game));
            scheduleBot();
          } else if (m.t === 'act') {
            if (!room.game) return;
            E.apply(room.game, 0, m.action || {});
            broadcast(E.takeFx(room.game));
            scheduleBot();
          } else if (m.t === 'rematch') {
            clearTimeout(room.botTimer); room.botTimer = null;
            room.game = null;
            room.slots[0].emperorId = null;
            room.slots[1].emperorId = randEmp();
            broadcast();
          }
        } catch (e) {
          out({ t: 'error', msg: e.message || '出错了' });
        }
      }

      return { readyState: 1, send(raw) { handle(JSON.parse(raw)); }, close() {} };
    },
  };
})();
