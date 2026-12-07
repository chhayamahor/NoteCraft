import { Module } from '@nestjs/common';
import { FormattingModule } from '../formatting/formatting.module';
import { NotesController } from './notes.controller';
import { NotesService } from './notes.service';

@Module({
  imports: [FormattingModule],
  controllers: [NotesController],
  providers: [NotesService],
})
export class NotesModule {}
