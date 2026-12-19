import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { Role } from '../entities';
import { Roles } from '../auth/decorators';
import { ApplicationsService } from './applications.service';

// Lecture : tout le monde. Écriture : Admin + DevOps
@Controller('applications')
export class ApplicationsController {
  constructor(private apps: ApplicationsService) {}

  @Get()
  findAll(@Query() query) {
    return this.apps.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.apps.findOne(id);
  }

  @Roles(Role.ADMIN, Role.DEVOPS)
  @Post()
  create(@Body() body) {
    return this.apps.create(body);
  }

  @Roles(Role.ADMIN, Role.DEVOPS)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() body) {
    return this.apps.update(id, body);
  }

  @Roles(Role.ADMIN, Role.DEVOPS)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.apps.remove(id);
  }
}
