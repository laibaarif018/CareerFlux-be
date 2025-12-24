import { Injectable,NotFoundException } from '@nestjs/common';
import { InjectModel} from '@nestjs/mongoose';
import { Model,isValidObjectId } from 'mongoose';
import { User } from './user.schema';
import { UserDto } from './__dto__/user.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UserService {
     constructor(@InjectModel(User.name) private userModel: Model<User>) {}

     
 async create(createUserDto: UserDto): Promise<User> {
  const newUser = new this.userModel(createUserDto); 
  return newUser.save();
}
    
  async findUser(identifier: string) {
    if (isValidObjectId(identifier)) {
      console.log("in find user ")
      const userById = await this.userModel.findOne({ _id: identifier });
      if (!userById) throw new NotFoundException('User not found');
      return userById;
    }

    const userByEmail = await this.userModel.findOne({ email: identifier });
    if (!userByEmail) throw new NotFoundException('User not found');
    return userByEmail;
  }

}
