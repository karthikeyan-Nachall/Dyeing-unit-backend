import { get } from 'http';
import {ApplicationConfig, RateCalculatorApiApplication} from './application';
import fetch from 'node-fetch';

export * from './application';

export async function main(options: ApplicationConfig = {}) {
  const app = new RateCalculatorApiApplication(options);
  await app.boot();
  await app.start();


  
  
  

  const url = app.restServer.url;
  console.log(`Server is running at ${url}`);
  const healthUrl =` ${url}/health`;
  const healthResponse = await fetch(healthUrl);
  const healthData = await healthResponse.json() as { status: string };
  console.log(`Health check: ${healthData.status === 'ok' ? 'OK' : 'ERROR'}`);
  console.log(`Try ${url}/ping`);

  return app;
}

if (require.main === module) {
  // Run the application
  const config = {
    rest: {
      port: +(process.env.PORT ?? 3000 ),
      host: process.env.HOST,
  
      gracePeriodForClose: 5000,
      openApiSpec: {
        setServersFromRequest: true,
      },
    },
  };
  main(config).catch(err => {
    console.error('Cannot start the application.', err);
    process.exit(1);
  });
}
