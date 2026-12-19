import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { Role } from '../entities';
import { Roles } from '../auth/decorators';
import { AlertsService } from './alerts.service';

@Controller('alerts')
export class AlertsController {
  constructor(private service: AlertsService) {}

  // ----- Seuils -----
  @Get('rules')
  findRules(@Query('serverId') serverId?: string) {
    return this.service.findRules(serverId);
  }

  @Roles(Role.ADMIN, Role.DEVOPS)
  @Post('rules')
  createRule(@Body() body) {
    return this.service.createRule(body);
  }

  @Roles(Role.ADMIN, Role.DEVOPS)
  @Patch('rules/:id')
  updateRule(@Param('id', ParseIntPipe) id: number, @Body() body) {
    return this.service.updateRule(id, body);
  }

  @Roles(Role.ADMIN, Role.DEVOPS)
  @Delete('rules/:id')
  removeRule(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeRule(id);
  }

  // ----- Alertes -----
  @Get()
  findAlerts(@Query() query) {
    return this.service.findAlerts(query);
  }

  @Roles(Role.ADMIN, Role.DEVOPS)
  @Patch(':id/acknowledge')
  acknowledge(@Param('id', ParseIntPipe) id: number) {
    return this.service.setStatus(id, 'ACKNOWLEDGED');
  }

  @Roles(Role.ADMIN, Role.DEVOPS)
  @Patch(':id/resolve')
  resolve(@Param('id', ParseIntPipe) id: number) {
    return this.service.setStatus(id, 'RESOLVED');
  }
}
