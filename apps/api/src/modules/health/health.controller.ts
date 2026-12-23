import { Controller, Get } from '@nestjs/common';

export interface HealthStatus {
  service: string;
  status: 'ok';
  timestamp: string;
}

@Controller('health')
export class HealthController {
  @Get()
  getHealth(): HealthStatus {
    return {
      service: 'inventory-api',
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }
}
