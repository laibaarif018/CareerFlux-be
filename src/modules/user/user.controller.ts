import { Controller, Get,Param,Body ,Post} from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import { UserService } from './user.service';
import { User } from './user.schema';
import { UserDto } from './__dto__/user.dto';

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}
   @Post()
  @ApiResponse({ status: 201, description: 'User created successfully' })
  async create(@Body() createUserDto: UserDto): Promise<User> {
      return this.userService.create(createUserDto);
  }
  
  @Get(':id')
  @ApiResponse({ status: 200, description: 'User retrieved successfully' })
  findOne(@Param('id') id: string): Promise<User> {
    return this.userService.findUser(id);
  }
}
