// Compact irradiance cache from physical scene meshes. Build only.
#include <vector>
#include <cmath>
#include <algorithm>
#include <cstdio>
#include <atomic>
#include <thread>
#include <fstream>
using namespace std;
struct V{
 float x,y,z;
 V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(float b)const{return {x*b,y*b,z*b};}
 float length()const{return sqrt(x*x+y*y+z*z);}
 auto& operator[](int i){return (&x)[i];}
};
struct Triangle{V a,b,c;};
struct Color{float r=0,g=0,b=0,a=0;};
const int W=96,H=120,D=420,K=2;
const float S=.046875f,SS=S/K;
const V base={-2.25,-.1,-2.75};
vector<uint8_t> cells(W*H*D*K*K*K);
vector<Color> light(W*H*D);
vector<uint8_t> out(W*H*D*4);
inline int cell(int x,int y,int z){return (z*H*K+y)*W*K+x;}
inline int pix(int x,int y,int z){return (z*H+y)*W+x;}
inline void stamp(V a){
 int x=floor(a.x),y=floor(a.y),z=floor(a.z);
 if((unsigned)x<W*K&&(unsigned)y<H*K&&(unsigned)z<D*K)cells[cell(x,y,z)]=1;
}
void draw(Triangle& t){
 V a=(t.a-base)*(1.f/SS),b=(t.b-base)*(1.f/SS),c=(t.c-base)*(1.f/SS);
 if((a-b).length()>(c-a).length())swap(c,b);
 int n=ceil(max((b-a).length(),(c-a).length())*1.37f);
 for(int i=0;i<=n;i++){
   float u=(float)i/max(1,n);
   V A=a+(b-a)*u,B=a+(c-a)*u;
   int m=ceil((B-A).length()*1.37f);
   for(int j=0;j<=m;j++)stamp(A+(B-A)*((float)j/max(1,m)));
 }
}
inline float trace(V a,V d,int n,int start=1){
 // Keep grazing occlusion continuous by using the first obstruction distance.
 V p=a+d*(float)start;
 for(int i=start;i<n;i++,p=p+d){
  int x=(int)p.x,y=(int)p.y,z=(int)p.z;
  if((unsigned)x>=W*K||(unsigned)y>=H*K||(unsigned)z>=D*K)return .0f;
  if(cells[cell(x,y,z)]!=0)return (float)i;
 }
 return 0;
}
struct Lamp{V p,axis,color;float power,reach;};
vector<Lamp> lamps={
 {{.12,2.208,-.506},{1.45,0,0},{.74,1.,.82},1.76,4.25},
 {{.926,2.21,1.393},{0,0,1.1},{.65,.92,.86},1.06,3.4},
 {{-1.64,1.16,-.36},{0,.07,0},{1.,.208,.046},.37,1.91},
 {{-1.64,1.16,.36},{0,.07,0},{1.,.22,.068},.37,1.91},
 {{1.21,1.58,2.38},{.96,.29,0},{.52,.82,1.},1.24,3.25},
 {{-.45,3.46,5.04},{.78,0,0},{.55,.82,.81},1.19,3.83},
 {{-.344,5.06,10.01},{0,0,1.59},{.74,.98,.91},1.49,4.5},
 {{.214,5.046,11.99},{1.09,0,0},{.88,.96,.78},1.09,3.36},
 {{1.22,4.45,7.69},{.95,.19,0},{.55,.83,1.},1.42,3.6},
 {{-.028,4.58,10.088},{.2,0,.08},{1.,.81,.58},.42,1.89},
 {{0.,4.22,12.86},{.41,0,0},{1.,.28,.09},.38,1.92},
 {{-1.01,4.67,14.75},{0,.23,.51},{.61,.84,.91},.59,2.39},
 {{.813,3.82,14.66},{.28,0,.07},{1.,.315,.055},.31,1.37}
};
const int N=24;
V dirs[N];
atomic<int> nextZ{0};
void bakeSamples(){
 while(true){
 int z=nextZ.fetch_add(1);
 if(z>=D)return;
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  V q={(float)(x*K+1),(float)(y*K+1),(float)(z*K+1)};
  V p=q*SS+base;
  if(p.z<2.54&&p.y>2.54)continue;
  if(p.z>7.47&&p.y<2.5)continue;
  if(p.z>16.21)continue;
  if(2.62<p.z&&p.z<7.38&&(p.x< -1.26||p.x>.38))continue;
  if(p.z>13.58&&(p.x< -1.43||p.x>1.43))continue;
  float occ=0;
  for(int j=0;j<N;j++){
   float f=trace(q,dirs[j],26,1);
   if(f>0)occ+=max(0.f,1.f-f*.038f);
  }
  float ao=clamp(1.33f-1.67f*occ/N,.16f,1.f);
  V c=V{.041,.048,.046}*ao;
  for(auto& l:lamps){
   V delta=l.p-p;float dist=delta.length();
   if(dist>l.reach)continue;
   float t=0;
   for(int j=0;j<9;j++){
    V d=delta+l.axis*((float)(j-4)/9.f);
    int steps=ceil(d.length()/SS);
    float r=trace(q,d*(1.f/max(.001f,d.length())),steps-6,2);
    t+=r==0?1.f:(.18f*min(1.f,r/10.f));
   }
   float fall=clamp((1.f-dist/l.reach)*2.5f,0.f,1.f);
   float lumi=(.043+.957*t/9.)*l.power*fall/(dist*dist+.28);
   c=c+l.color*lumi;
  }
  light[pix(x,y,z)]={c.x,c.y,c.z,ao};
 }
 }
}
int main(){
 for(int j=0;j<N;j++){
  float z=(j+.5f)*2/N-1, a=j*2.39996323f;
  float r=sqrt(1-z*z);dirs[j]={r*cos(a),r*sin(a),z};
 }
 ifstream f("art/scene.bin",ios::binary);
 Triangle t;
 int n=0;
 while(f.read((char*)&t,sizeof(t))){draw(t);n++;}
 if(n==0)return 1;
 printf("%d triangles voxelized.\n",n);fflush(stdout);
 vector<thread> w;
 for(int i=0;i<6;i++)w.emplace_back(bakeSamples);
 for(auto& t:w)t.join();
 // Diffuse through a short spatial kernel, maintaining high frequency contact shadows.
 vector<Color> copy;
 for(int axis:{1,W,W*H}){
  copy=light;
  for(int j=axis*2;j<light.size()-axis*2;j++){
   float *dst=&light[j].r;
   for(int k=0;k<4;k++){
    float sum=0;
    for(int i=-2;i<=2;i++){
     float a=k==3?.86f:.559f;
     float weight=i==0?a:abs(i)==1?(1-a)*.434f:(1-a)*.066f;
     sum+=weight*(&copy[j+axis*i].r)[k];
    }
    dst[k]=sum;
   }
  }
 }
 for(size_t j=0;j<light.size();j++){
  for(int k=0;k<4;k++){
   float v=(&light[j].r)[k];
   if(k<3)v=sqrt(v/3.25f);
   out[j*4+k]=min(255,(int)round(v*127.5)*2);
  }
 }
 ofstream o("art/light.raw",ios::binary);o.write((char*)out.data(),out.size());
}
