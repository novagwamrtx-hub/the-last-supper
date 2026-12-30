"""Integrate irradiance from the refectory windows into six RGB lobes per probe.
Run on a CUDA machine with PyTorch, or use a reduced sample count on a CPU.
The only output is a table of numbers. No photographs, models or image files.
"""
import math
from pathlib import Path
import torch

def bake(samples=8192, bounces=4):
    device = 'cuda' if torch.cuda.is_available() else 'cpu'
    print(torch.cuda.get_device_name(0) if device == 'cuda' else device)
    torch.manual_seed(1498)
    def v(x):
        return torch.as_tensor(x, device=device, dtype=torch.float32)
    def rand(*shape):
        return torch.rand(*shape, device=device)
    def unit(n):
        return torch.nn.functional.normalize(n, dim=-1)
    def span(a,b,n):
        return torch.linspace(a,b,n,device=device)
    # Back wall at z = -16.3, the table is parallel to X at z = 0.
    z,y,x = torch.meshgrid(span(-16.25,4.0,23),span(-2.95,5.45,11),
                           span(-6,6,17),indexing='ij')
    probes = torch.stack([x,y,z],-1).reshape(-1,3)
    low, high = v([-6.08,-3,-16.3]),v([6.08,5.50,11.0])
    axes = torch.cat((torch.eye(3,device=device),-torch.eye(3,device=device)))
    wall = v([.56,.46,.32])
    sky = v([4.1,5.5,7.8])
    sun = v([10.8,8.35,5.3])
    output=[]
    h = span(-1+1/samples,1-1/samples,samples)
    r = (1-h*h).sqrt()
    angle = torch.arange(samples,device=device)*2.39996323
    d0 = torch.stack((r*angle.cos(),h,r*angle.sin()),1)
    # Integrate the cosine-weighted sky and bounced light at each point.
    weights=(d0@axes.T).clamp(min=0).T
    weights/=weights.sum(1,keepdim=True)
    for probe in probes.split(64):
        size = len(probe),samples,3
        d = d0.expand(size)
        p = probe[:,None,:].expand(size)
        total = torch.zeros_like(p)
        energy = torch.ones_like(p)
        for _ in range(bounces):
            distance = (torch.where(d>0,high,low) - p) / (d+1e-10)
            dist, axis = distance.min(-1,keepdim=True)
            p = p + d*dist
            x,y,z = p.split(1,-1)
            back = (z < -16.29)
            front = (z > 10.99)
            side = (x < -6.07)
            window = back & (y < 1.91) & (y > -1.65) & ((x.abs()<1.55) | ((x.abs()>2.93)&(x.abs()<4.52)))
            opening = side & (z>2.65) & (z<9.5) & (y>-.55) & (y<4.96)
            total += energy * (window * sky + opening * sun + front*v([.58,.48,.36]))
            tint = torch.where(y<-2.99,v([.38,.26,.16]),wall)
            tint = torch.where(y>5.49,v([.2,.15,.11]),tint)
            panel = (x.abs()>6.07) & (y<3.6) & (y>-1.9) & (z<2)
            tint = torch.where(panel,v([.21,.19,.095]),tint)
            energy *= tint * ~(opening | window | front)
            normal = -torch.zeros_like(p).scatter_(-1,axis,1) * d.sign()
            p += normal * .001
            # A uniform direction plus the normal gives a cosine lobe.
            u = rand(*size[:-1],1)*2-1
            phi = rand(*size[:-1],1)*2*math.pi
            radial = (1-u*u).sqrt()
            d = unit(normal + torch.cat((radial*phi.cos(),u,radial*phi.sin()),-1))
        output.append(weights @ total)
    values=torch.cat(output).transpose(0,1).contiguous()
    print('At the centre',values[len(axes)*0:6, (16*11+4)*17+8])
    # Square-root encoding leaves more precision in the shadows.
    q = (values.clamp(0,4).sqrt()*127.5).round().byte().cpu().numpy()
    lines = [','.join(map(str,row)) for row in q.reshape(-1,17*3)]
    path = Path('light.js')
    path.write_text('// Rebuild with tools/light.py - 17 x 11 x 23 RGB ambient cubes.\nexport default new Uint8Array([\n' + ',\n'.join(lines) + '\n]);\n')
    print(path, path.stat().st_size, 'bytes')

if __name__ == '__main__':
    bake(16384 if torch.cuda.is_available() else 512)
