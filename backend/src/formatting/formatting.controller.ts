import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { FormattingService } from './formatting.service';

class PreviewDto {
  @IsString()
  @MinLength(1)
  @MaxLength(50000)
  content: string;
}

@UseGuards(JwtAuthGuard)
@Controller('format')
export class FormattingController {
  constructor(private readonly formatting: FormattingService) {}

  @Post('preview')
  preview(@Body() input: PreviewDto) {
    return { formattedContent: this.formatting.format(input.content) };
  }
}
