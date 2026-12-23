import { Controller, Get } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../../common/decorators/public.decorator';

export interface HealthStatus {
  service: string;
  status: 'ok';
  timestamp: string;
}

@Controller('health')
@Public()
@SkipThrottle()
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
