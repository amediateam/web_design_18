export const model={radius:620,perspective:2050,width:189.5625,height:337,mobileScale:.686,knots:[[0,0],[.15,0],[.19,.9],[.5,1],[.81,.9],[.85,0],[1,0]]};
export function phase(time,delay,duration){return ((time-delay)/duration%1+1)%1}
export function opacity(q){for(let i=1;i<model.knots.length;i++){const [a,x]=model.knots[i-1],[b,y]=model.knots[i];if(q<=b)return x+(y-x)*(q-a)/(b-a)}return 0}
export function angle(q){return 115-230*q}
export function projection(q,scale=1){const a=angle(q)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),r=model.radius,p=model.perspective,points=[];for(const x of [-model.width/2,model.width/2])for(const y of [-model.height/2,model.height/2]){const X=c*x-r*s,Z=-s*x+r*(1-c),f=p/(p-Z);points.push([scale*X*f,scale*y*f])}const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);return {x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys),opacity:opacity(q)}}
