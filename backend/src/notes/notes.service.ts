import { Injectable, NotFoundException } from '@nestjs/common';
import { Note } from '@prisma/client';
import { AuthUser } from '../auth/jwt.strategy';
import { FormattingService } from '../formatting/formatting.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateNoteDto } from './dto/create-note.dto';
import { UpdateNoteDto } from './dto/update-note.dto';

export interface NoteFilters {
  q?: string;
  category?: string;
  favorite?: boolean;
  archived?: boolean;
  trashed?: boolean;
}

@Injectable()
export class NotesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly formatting: FormattingService,
  ) {}

  private normalizeTags(tags?: string[]): string[] {
    if (!tags) return [];
    const seen = new Set<string>();
    const cleaned: string[] = [];
    for (const raw of tags) {
      const tag = raw.trim().replace(/^#/, '');
      if (tag && !seen.has(tag.toLowerCase())) {
        seen.add(tag.toLowerCase());
        cleaned.push(tag);
      }
    }
    return cleaned.slice(0, 12);
  }

  private normalizeCategory(category?: string): string {
    const trimmed = category?.trim();
    return trimmed && trimmed.length > 0 ? trimmed : 'General';
  }

  private serialize(note: Note) {
    let parsedTags: string[] = [];
    try {
      const value = JSON.parse(note.tags);
      if (Array.isArray(value)) {
        parsedTags = value.filter((item): item is string => typeof item === 'string');
      }
    } catch {
      parsedTags = [];
    }
    return {
      ...note,
      tags: parsedTags,
    };
  }

  async findAll(user: AuthUser, filters: NoteFilters | string = {}) {
    const normalized: NoteFilters =
      typeof filters === 'string' ? { q: filters } : filters;
    const search = normalized.q?.trim();
    const category = normalized.category?.trim();

    const notes = await this.prisma.note.findMany({
      where: {
        userId: user.id,
        ...(category ? { category } : {}),
        ...(normalized.favorite !== undefined ? { isFavorite: normalized.favorite } : {}),
        ...(normalized.archived !== undefined ? { isArchived: normalized.archived } : {}),
        ...(normalized.trashed !== undefined ? { isTrashed: normalized.trashed } : {}),
        ...(search
          ? {
              OR: [
                { title: { contains: search } },
                { originalContent: { contains: search } },
                { formattedContent: { contains: search } },
                { category: { contains: search } },
                { tags: { contains: search } },
              ],
            }
          : {}),
      },
      orderBy: { updatedAt: 'desc' },
    });

    return notes.map((note) => this.serialize(note));
  }

  async findOne(user: AuthUser, id: string) {
    const note = await this.prisma.note.findFirst({ where: { id, userId: user.id } });
    if (!note) throw new NotFoundException('Note not found');
    return this.serialize(note);
  }

  async create(user: AuthUser, input: CreateNoteDto) {
    const originalContent = input.originalContent.trim();
    const note = await this.prisma.note.create({
      data: {
        title: input.title.trim(),
        originalContent,
        formattedContent: this.formatting.format(originalContent),
        category: this.normalizeCategory(input.category),
        tags: JSON.stringify(this.normalizeTags(input.tags)),
        isFavorite: input.isFavorite ?? false,
        isArchived: input.isArchived ?? false,
        isTrashed: input.isTrashed ?? false,
        trashedAt: input.isTrashed ? new Date() : null,
        userId: user.id,
      },
    });
    return this.serialize(note);
  }

  async update(user: AuthUser, id: string, input: UpdateNoteDto) {
    await this.findOne(user, id);
    const originalContent = input.originalContent?.trim();
    const note = await this.prisma.note.update({
      where: { id },
      data: {
        ...(input.title !== undefined ? { title: input.title.trim() } : {}),
        ...(originalContent !== undefined
          ? {
              originalContent,
              formattedContent: this.formatting.format(originalContent),
            }
          : {}),
        ...(input.category !== undefined
          ? { category: this.normalizeCategory(input.category) }
          : {}),
        ...(input.tags !== undefined
          ? { tags: JSON.stringify(this.normalizeTags(input.tags)) }
          : {}),
        ...(input.isFavorite !== undefined ? { isFavorite: input.isFavorite } : {}),
        ...(input.isArchived !== undefined ? { isArchived: input.isArchived } : {}),
        ...(input.isTrashed !== undefined
          ? {
              isTrashed: input.isTrashed,
              trashedAt: input.isTrashed ? new Date() : null,
            }
          : {}),
      },
    });
    return this.serialize(note);
  }

  async remove(user: AuthUser, id: string, permanent = false) {
    const existing = await this.findOne(user, id);
    if (permanent || existing.isTrashed) {
      await this.prisma.note.delete({ where: { id } });
      return { success: true, permanent: true };
    }
    const trashed = await this.prisma.note.update({
      where: { id },
      data: {
        isTrashed: true,
        trashedAt: new Date(),
      },
    });
    return {
      success: true,
      permanent: false,
      note: this.serialize(trashed),
    };
  }

  async emptyTrash(user: AuthUser) {
    const result = await this.prisma.note.deleteMany({
      where: { userId: user.id, isTrashed: true },
    });
    return { success: true, deletedCount: result.count };
  }
}
