import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { Role } from '../entities';
import { Roles } from '../auth/decorators';
import { ServersService } from './servers.service';

// Lecture : tout le monde. Écriture : Admin + DevOps
@Controller('servers')
export class ServersController {
  constructor(private servers: ServersService) {}

  @Get()
  findAll(@Query() query) {
    return this.servers.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.servers.findOne(id);
  }

  @Roles(Role.ADMIN, Role.DEVOPS)
  @Post()
  create(@Body() body) {
    return this.servers.create(body);
  }

  @Roles(Role.ADMIN, Role.DEVOPS)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() body) {
    return this.servers.update(id, body);
  }

  @Roles(Role.ADMIN, Role.DEVOPS)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.servers.remove(id);
  }
}
