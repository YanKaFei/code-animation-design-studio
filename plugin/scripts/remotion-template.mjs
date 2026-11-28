import {cpSync} from 'node:fs';
import path from 'node:path';

/** A project starts with the shipped files and installs dependencies from its own lockfile. */
export function copyRemotionTemplate(source,destination){
 cpSync(source,destination,{recursive:true,filter:file=>!['node_modules','.DS_Store'].includes(path.basename(file))});
}
