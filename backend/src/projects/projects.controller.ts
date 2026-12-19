import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { Role } from '../entities';
import { Roles } from '../auth/decorators';
import { ProjectsService } from './projects.service';

// Lecture : tout le monde. Écriture : Admin (gère projets, équipes, environnements)
@Controller('projects')
export class ProjectsController {
  constructor(private service: ProjectsService) {}

  @Get()
  findAll(@Query() query) {
    return this.service.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Roles(Role.ADMIN)
  @Post()
  create(@Body() body) {
    return this.service.create(body);
  }

  @Roles(Role.ADMIN)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() body) {
    return this.service.update(id, body);
  }

  @Roles(Role.ADMIN)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}

@Controller('environments')
export class EnvironmentsController {
  constructor(private service: ProjectsService) {}

  @Get()
  findAll() {
    return this.service.findEnvironments();
  }

  @Roles(Role.ADMIN)
  @Post()
  create(@Body() body) {
    return this.service.createEnvironment(body);
  }

  @Roles(Role.ADMIN)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() body) {
    return this.service.updateEnvironment(id, body);
  }

  @Roles(Role.ADMIN)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeEnvironment(id);
  }
}
