import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthUser } from '../auth/jwt.strategy';
import { CreateNoteDto } from './dto/create-note.dto';
import { UpdateNoteDto } from './dto/update-note.dto';
import { NotesService } from './notes.service';

class SearchNotesDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  q?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  category?: string;

  @IsOptional()
  @IsIn(['true', 'false'])
  favorite?: string;

  @IsOptional()
  @IsIn(['true', 'false'])
  archived?: string;

  @IsOptional()
  @IsIn(['true', 'false'])
  trashed?: string;
}

@UseGuards(JwtAuthGuard)
@Controller('notes')
export class NotesController {
  constructor(private readonly notes: NotesService) {}

  @Get()
  findAll(@Request() req: { user: AuthUser }, @Query() query: SearchNotesDto) {
    return this.notes.findAll(req.user, {
      q: query.q,
      category: query.category,
      favorite: query.favorite === 'true' ? true : query.favorite === 'false' ? false : undefined,
      archived: query.archived === 'true' ? true : query.archived === 'false' ? false : undefined,
      trashed: query.trashed === 'true' ? true : query.trashed === 'false' ? false : undefined,
    });
  }

  @Post()
  create(@Request() req: { user: AuthUser }, @Body() input: CreateNoteDto) {
    return this.notes.create(req.user, input);
  }

  @Get(':id')
  findOne(@Request() req: { user: AuthUser }, @Param('id') id: string) {
    return this.notes.findOne(req.user, id);
  }

  @Put(':id')
  update(
    @Request() req: { user: AuthUser },
    @Param('id') id: string,
    @Body() input: UpdateNoteDto,
  ) {
    return this.notes.update(req.user, id, input);
  }

  @Delete('trash/empty')
  emptyTrash(@Request() req: { user: AuthUser }) {
    return this.notes.emptyTrash(req.user);
  }

  @Delete(':id')
  remove(
    @Request() req: { user: AuthUser },
    @Param('id') id: string,
    @Query('permanent') permanent?: string,
  ) {
    return this.notes.remove(req.user, id, permanent === 'true');
  }
}
