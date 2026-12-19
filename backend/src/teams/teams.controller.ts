import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { Role } from '../entities';
import { Roles } from '../auth/decorators';
import { TeamsService } from './teams.service';

@Controller('teams')
export class TeamsController {
  constructor(private teams: TeamsService) {}

  @Get()
  findAll() {
    return this.teams.findAll();
  }

  @Roles(Role.ADMIN)
  @Post()
  create(@Body() body) {
    return this.teams.create(body);
  }

  @Roles(Role.ADMIN)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() body) {
    return this.teams.update(id, body);
  }

  @Roles(Role.ADMIN)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.teams.remove(id);
  }
}
