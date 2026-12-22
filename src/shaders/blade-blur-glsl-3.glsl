),sweepExposure.y,uv,glass);
  // All three layers are premultiplied. The cabin always remains in front.
  return cabinPixel+(1.-cabinPixel.a)*(l+(1.-l.a)*r);
}
