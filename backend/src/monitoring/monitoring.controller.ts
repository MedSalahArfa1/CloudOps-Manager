import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { MonitoringService } from './monitoring.service';

@Controller('monitoring')
export class MonitoringController {
  constructor(private monitoring: MonitoringService) {}

  // GET /api/monitoring/servers/1?limit=30
  @Get('servers/:id')
  serverMetrics(@Param('id', ParseIntPipe) id: number, @Query('limit') limit?: string) {
    return this.monitoring.getServerMetrics(id, Number(limit) || 30);
  }
}
