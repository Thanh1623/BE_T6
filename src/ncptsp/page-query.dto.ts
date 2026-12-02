import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

/** URL searchParams for page BFFs. Extra keys 400 (`forbidNonWhitelisted`). */
export class PageQueryDto {
  @IsOptional() @IsString() @ApiPropertyOptional() range?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() from?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() to?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() team?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() channels?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() scope?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() group?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() q?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() status?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() dv?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() dt?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() spu?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() mode?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() sort?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() dir?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() page?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() market?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() wh?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() tab?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() t?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() kind?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() check?: string;
  @IsOptional() @IsString() @ApiPropertyOptional({ name: 'tiktok_ok' })
  tiktok_ok?: string;
  @IsOptional() @IsString() @ApiPropertyOptional({ name: 'tiktok_error' })
  tiktok_error?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() loai?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() view?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() stage?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() here?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() month?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() mine?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() result?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() source?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() size?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() platform?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() product?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() ch?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() ts?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() cs?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() keys?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() code?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() cat?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() created?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() age?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() id?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() sku?: string;
  @IsOptional() @IsString() @ApiPropertyOptional() minv?: string;
}

export function pageQuery(dto: PageQueryDto): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(dto)) {
    if (typeof value === 'string' && key !== 'check') out[key] = value;
  }
  return out;
}
