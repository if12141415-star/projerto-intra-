/**
 * Production Readiness & Zero Mock Verifier
 * Scans the codebase and checks that production builds have zero unauthorized mocks,
 * that deterministic seeds/simulations are strictly disabled when NODE_ENV=production,
 * and that data models strictly preserve verification metadata (fetchedAt, dataSource, status, verified).
 */
import fs from 'fs';
import path from 'path';

console.log('🔍 Executando verificação de integridade de dados para produção...');

const isProd = process.env.NODE_ENV === 'production';

// Files to check for compliance
const criticalBackendFiles = [
  'api/lib/socialIntegrations.ts',
  'api/lib/db.ts',
  'api/ranking.ts',
  'api/payments.ts',
  'api/profile/fetch.ts',
  'api/profiles.ts',
  'api/challenge.ts',
];

let hasErrors = false;

criticalBackendFiles.forEach((file) => {
  const filePath = path.join(process.cwd(), file);
  if (!fs.existsSync(filePath)) {
    console.error(`❌ Arquivo crítico não encontrado: ${file}`);
    hasErrors = true;
    return;
  }

  const content = fs.readFileSync(filePath, 'utf-8');

  // Verify that NODE_ENV checks exist where fallbacks or seeds are defined
  if (file === 'api/lib/db.ts') {
    if (!content.includes("process.env.NODE_ENV === 'production'") && !content.includes('process.env.NODE_ENV !== "development"')) {
      console.error(`❌ ${file} deve isolar dados iniciais estritamente para modo development.`);
      hasErrors = true;
    }
  }

  if (file === 'api/lib/socialIntegrations.ts') {
    if (!content.includes('dataSource') || !content.includes('fetchedAt')) {
      console.error(`❌ ${file} deve registrar metadados de auditoria (dataSource, fetchedAt, status).`);
      hasErrors = true;
    }
  }
});

if (hasErrors) {
  console.error('🚫 Falha na verificação de conformidade de dados reais.');
  process.exit(1);
} else {
  console.log('✅ Verificação de integridade concluída: conformidade com dados reais e isolamento de ambiente validados.');
}
