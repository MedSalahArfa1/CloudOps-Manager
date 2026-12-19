import { Body, Controller, Get, Patch, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { CurrentUser, Public } from './decorators';

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Public()
  @Post('register')
  register(@Body() body) {
    return this.auth.register(body);
  }

  @Public()
  @Post('login')
  login(@Body() body) {
    return this.auth.login(body);
  }

  // Profil de l'utilisateur connecté
  @Get('me')
  me(@CurrentUser() user) {
    return this.auth.getProfile(user.sub);
  }

  @Patch('me')
  updateMe(@CurrentUser() user, @Body() body) {
    return this.auth.updateProfile(user.sub, body);
  }
}
