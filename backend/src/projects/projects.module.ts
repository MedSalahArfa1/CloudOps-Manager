import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Environment, Project } from '../entities';
import { EnvironmentsController, ProjectsController } from './projects.controller';
import { ProjectsService } from './projects.service';

@Module({
  imports: [TypeOrmModule.forFeature([Project, Environment])],
  controllers: [ProjectsController, EnvironmentsController],
  providers: [ProjectsService],
})
export class ProjectsModule {}
