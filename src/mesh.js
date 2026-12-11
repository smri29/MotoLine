import {Mesh,MeshBuilder,VertexData,Vector3} from '@babylonjs/core';
import {pose} from './track.js';
export function strip(scene,name,left,right,from,to,step,material,elev=0,uvX=1,uvZ=16){
 const positions=[],normals=[],uvs=[],indices=[];let row=0;
 for(let z=from;z<=to+.00001;z+=step){
   const zz=Math.min(z,to),a=pose(zz,left),b=pose(zz,right);
   positions.push(a.x,a.y+elev,a.z,b.x,b.y+elev,b.z);
   normals.push(0,1,0,0,1,0);uvs.push(0,zz/uvZ,uvX,zz/uvZ);
   if(row>0){const k=row*2;indices.push(k-2,k,k-1,k-1,k,k+1);}
   row++;
 }
 // For non-integer endpoints, ensure a last row at to; render has no missing seam.
 const mesh=new Mesh(name,scene);const data=new VertexData();data.positions=positions;data.indices=indices;data.normals=normals;data.uvs=uvs;data.applyToMesh(mesh);
 mesh.material=material;mesh.isPickable=false;mesh.receiveShadows=true;mesh.alwaysSelectAsActiveMesh=true;return mesh;
}
export function sideRibbon(scene,name,lateral,from,to,step,height,thick,material){
 // Vertical steel rails follow the curve; useful even without any third-party model.
 const positions=[],indices=[],normals=[],uvs=[];let i=0;
 for(let z=from;z<=to+.00001;z+=step){const p=pose(Math.min(z,to),lateral);
  positions.push(p.x,p.y+height-thick/2,p.z,p.x,p.y+height+thick/2,p.z);
  normals.push(1,0,0,1,0,0);uvs.push(0,z/10,1,z/10);
  if(i){const k=i*2;indices.push(k-2,k,k-1,k-1,k,k+1);}i++;
 }
 const mesh=new Mesh(name,scene),d=new VertexData();d.positions=positions;d.indices=indices;d.normals=normals;d.uvs=uvs;d.applyToMesh(mesh);mesh.material=material;mesh.isPickable=false;mesh.alwaysSelectAsActiveMesh=true;return mesh;
}
export function box(scene,name,parent,mat,w,h,d,x=0,y=0,z=0){
 const m=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);m.material=mat;if(parent)m.parent=parent;m.position.set(x,y,z);m.isPickable=false;return m;
}
export function sphere(scene,name,parent,mat,diam,x=0,y=0,z=0,segments=16){
 const m=MeshBuilder.CreateSphere(name,{diameter:diam,segments},scene);m.material=mat;if(parent)m.parent=parent;m.position.set(x,y,z);m.isPickable=false;return m;
}
export function cyl(scene,name,parent,mat,rTop,rBottom,height,x=0,y=0,z=0,tess=12){
 const m=MeshBuilder.CreateCylinder(name,{diameterTop:rTop*2,diameterBottom:rBottom*2,height,tessellation:tess},scene);m.material=mat;if(parent)m.parent=parent;m.position.set(x,y,z);m.isPickable=false;return m;
}
