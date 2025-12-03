const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

const PORT = process.env.PORT || 3000;

async function killPort() {
  try {
    console.log(`🔍 Procurando processos na porta ${PORT}...`);
    
    if (process.platform === 'win32') {
      // Windows
      try {
        const { stdout } = await execPromise(`netstat -ano | findstr :${PORT}`);
        
        if (stdout) {
          const lines = stdout.split('\n');
          const pids = new Set();
          
          lines.forEach(line => {
            const parts = line.trim().split(/\s+/);
            const pid = parts[parts.length - 1];
            if (pid && !isNaN(pid)) {
              pids.add(pid);
            }
          });
          
          if (pids.size > 0) {
            console.log(`🔪 Encerrando ${pids.size} processo(s)...`);
            
            for (const pid of pids) {
              try {
                await execPromise(`taskkill /F /PID ${pid}`);
                console.log(`✅ Processo ${pid} encerrado`);
              } catch (err) {
                console.log(`⚠️ Não foi possível encerrar processo ${pid}`);
              }
            }
            
            // Aguardar um pouco para garantir que a porta foi liberada
            await new Promise(resolve => setTimeout(resolve, 1000));
            console.log(`✅ Porta ${PORT} liberada!\n`);
          } else {
            console.log(`✅ Porta ${PORT} já está livre\n`);
          }
        } else {
          console.log(`✅ Porta ${PORT} já está livre\n`);
        }
      } catch (err) {
        // Se não encontrou nada, a porta está livre
        console.log(`✅ Porta ${PORT} já está livre\n`);
      }
    } else {
      // Mac/Linux
      try {
        const { stdout } = await execPromise(`lsof -ti:${PORT}`);
        
        if (stdout.trim()) {
          const pids = stdout.trim().split('\n');
          console.log(`🔪 Encerrando ${pids.length} processo(s)...`);
          
          for (const pid of pids) {
            try {
              await execPromise(`kill -9 ${pid}`);
              console.log(`✅ Processo ${pid} encerrado`);
            } catch (err) {
              console.log(`⚠️ Não foi possível encerrar processo ${pid}`);
            }
          }
          
          await new Promise(resolve => setTimeout(resolve, 1000));
          console.log(`✅ Porta ${PORT} liberada!\n`);
        } else {
          console.log(`✅ Porta ${PORT} já está livre\n`);
        }
      } catch (err) {
        console.log(`✅ Porta ${PORT} já está livre\n`);
      }
    }
  } catch (error) {
    console.error('❌ Erro ao liberar porta:', error.message);
    process.exit(1);
  }
}

// Executar
killPort().then(() => {
  console.log('✅ Pronto para iniciar o servidor!\n');
  process.exit(0);
}).catch(err => {
  console.error('❌ Erro:', err);
  process.exit(1);
});
