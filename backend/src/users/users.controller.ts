import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { Role } from '../entities';
import { CurrentUser, Roles } from '../auth/decorators';
import { UsersService } from './users.service';

// Gestion des utilisateurs et des rôles : Admin uniquement
@Roles(Role.ADMIN)
@Controller('users')
export class UsersController {
  constructor(private users: UsersService) {}

  @Get()
  findAll() {
    return this.users.findAll();
  }

  @Post()
  create(@Body() body) {
    return this.users.create(body);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() body, @CurrentUser() me) {
    return this.users.update(id, body, me.sub);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() me) {
    return this.users.remove(id, me.sub);
  }
}
