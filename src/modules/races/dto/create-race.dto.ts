import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength } from 'class-validator';

export class CreateRaceDto {
  @ApiProperty({ example: 'Rautitan Stabil' })
  @IsString()
  @MaxLength(100)
  name: string;
}
